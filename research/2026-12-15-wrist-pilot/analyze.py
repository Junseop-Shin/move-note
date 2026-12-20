import hashlib
import json
import math
from pathlib import Path

import cv2 as cv
import mediapipe as mp
import numpy as np

ROOT = Path(__file__).resolve().parent
CACHE = ROOT / 'catalog'
HZ = 5
MODEL = 'fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1'


def sha(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


def landmarks(detector, frame):
    rgb = cv.cvtColor(frame, cv.COLOR_BGR2RGB)
    image = mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb)
    return [np.array([(p.x * image.width, p.y * image.height) for p in hand])
            for hand in detector.detect(image).hand_landmarks]


def measure(hands, review):
    left, top, right, bottom = review['roi']
    inside = [h for h in hands if left <= h[0, 0] <= right and top <= h[0, 1] <= bottom]
    if len(inside) != 1:
        return None, []
    hand = inside[0]
    dx, dy = hand[9] - hand[0]
    mode = review['signal']
    value = {'bend_y': dy, 'hand_angle': math.atan2(dy, dx),
             'knuckle_x': hand[5, 0] - hand[17, 0], 'weight_y': 0}[mode]
    indices = [5, 17] if mode == 'knuckle_x' else [0, 9]
    return float(value), hand[indices].round().astype(int).tolist()


def track(frames, seed, step):
    x, y, r = seed
    pts = np.float32([(x + u*r*.3, y + v*r*.3) for u in range(-2, 3) for v in range(-2, 3)])
    params = dict(winSize=(2*r+1, 2*r+1), maxLevel=3)
    path = [pts[12].copy()]
    last = frames[0]
    for i, gray in enumerate(frames[1:], 1):
        moved, good, _ = cv.calcOpticalFlowPyrLK(last, gray, pts, None, **params)
        back, found, _ = cv.calcOpticalFlowPyrLK(gray, last, moved, None, **params)
        valid = (good & found).ravel().astype(bool) & (np.abs(back-pts).max(axis=1) < 1.5)
        if valid.sum() < 5:
            raise ValueError(f'Track lost at frame {i}')
        pts += np.median((moved-pts)[valid], axis=0)
        last = gray
        if i % step == 0:
            path.append(pts[12].copy())
    return np.array(path).round().astype(int)


def compare(path, check, seeded=True):
    interval, offset, width, display_width, marks = check
    reference = offset + np.array(marks) * width / display_width
    # The initial manual click is also the tracking seed. Never score it.
    heights = path[::round(interval*HZ), 1]
    if len(heights) != len(reference):
        raise ValueError('Check frame count')
    err = np.abs(heights - reference)[int(seeded):]
    return dict(count=len(err), maePx=round(float(err.mean()), 2),
                rangePx=round(float(np.ptp(reference)), 2),
                relativePct=round(float(err.mean()/np.ptp(reference)*100), 2))


def curve(values):
    signal = np.array(values, dtype=float)
    valid = np.where(np.isfinite(signal))[0]
    if valid[0] != 0 or valid[-1] != len(signal)-1 or max(np.diff(valid)) > 2:
        raise ValueError('Missing endpoint or consecutive gaps')
    filled = np.interp(np.arange(len(signal)), valid, signal[valid])
    if np.ptp(filled) < 1e-5:
        raise ValueError('Constant signal')
    return ((filled-filled.min()) / np.ptp(filled)).round(4).tolist()


def pair_signal(frame, hands, mode, time):
    # These two silhouette measurements are specific to the reviewed camera cuts.
    if mode == 'gap':
        row = 360 if time == 3 else 330
        band = frame[row-2:row+3, 580:705].mean(axis=0)
        xs = np.flatnonzero(band[:, 1] > .52 * band[:, 2]) + 580
        if len(xs) < 2:
            raise ValueError('Missing sleeve gap')
        midpoints = (xs[:-1]+xs[1:])/2
        candidates = np.flatnonzero((midpoints > 626) & (midpoints < 666))
        if not len(candidates):
            raise ValueError('No central gap')
        i = candidates[np.diff(xs)[candidates].argmax()]
        left, right = map(int, xs[i:i+2])
        return -max(5, right-left), [[left, row], [right, row]]
    if mode == 'outline':
        b, _, r = frame[16:600, 60:542].astype('int16').transpose(2, 0, 1)
        y, x = np.where((r-b > 25) & (r > 130))
        if not len(x):
            raise ValueError('Missing fingertip contour')
        x, y = x+60, y+16
        distance = np.hypot(540-x, 435-y)
        far = distance >= np.percentile(distance, 99.85)
        tip = [int(x[far].mean()), int(y[far].mean())]
        return math.atan2(435-tip[1], 540-tip[0]), [[540, 435], tip]
    if mode == 'helper':
        helper = [hand for hand in hands if hand[0, 1] < 245]
        if len(helper) != 1:
            return None, []
        tip = helper[0][12].round().astype(int).tolist()
        return min(520, tip[1]), [tip]
    raise ValueError('Unknown two-hand signal')


def sample(source, review, detector):
    key = source['id']
    file = CACHE / (key + '.' + source['format'])
    if sha(file) != source['sha256']:
        raise ValueError('Check source ' + key)
    cap = cv.VideoCapture(str(file))
    fps = cap.get(cv.CAP_PROP_FPS)
    if fps not in (10, 25):
        raise ValueError(f'Unexpected frame rate {fps}')
    step = int(fps/HZ)
    start, end = [round(t*fps) for t in review['window']]
    repeat = review.get('repeat')
    track_end = round(repeat['window'][1]*fps) if repeat else end
    values, points, grays = [], [], []
    pair = review.get('axis') == 'pair'
    both = 0
    frame_id = seen = any_hand = selected = inside = 0
    while cap.grab():
        local = start <= frame_id <= end
        tracking = 'track' in review and start <= frame_id <= track_end
        if frame_id % step == 0 or tracking:
            ok, frame = cap.retrieve()
            if not ok:
                raise ValueError('Frame decode failed')
            if frame_id % step == 0:
                hands = landmarks(detector, frame)
                seen += 1
                any_hand += bool(hands)
                if local:
                    out = CACHE / f'{key}-{selected}.jpg'
                    if not cv.imwrite(str(out), frame, [cv.IMWRITE_JPEG_QUALITY, 88]):
                        raise ValueError('Frame write failed')
                    selected += 1
                    if pair:
                        both += len(hands) == 2
                        value, pts = pair_signal(frame, hands, review['signal'], frame_id/fps)
                        values.append(value)
                        points.append(pts)
                    elif 'roi' in review:
                        value, pts = measure(hands, review)
                        inside += value is not None
                        values.append(value)
                        points.append(pts)
            if tracking:
                grays.append(cv.cvtColor(frame, cv.COLOR_BGR2GRAY))
        frame_id += 1
    cap.release()
    if selected != (end-start)//step + 1:
        raise ValueError('Incomplete segment')
    stats = dict(fps=int(fps), frames=frame_id, sampled=seen, anyHand=any_hand, selected=selected)
    if pair:
        stats.update(bothDetected=both, measured=sum(bool(p) for p in points))
    else:
        stats['oneInBox'] = inside
    if 'track' in review:
        path = track(grays, review['track'], step)
        if repeat:
            first = round(repeat['window'][0]*HZ)-start//step
            check = [*review['check'][:4], repeat['marks']]
            stats['repeat'] = compare(path[first:], check, seeded=False)
        path = path[:selected]
        stats['check'] = compare(path, review['check'])
        values = -path[:, 1]
        points = [[pt] for pt in path.tolist()]
    phase = curve(values)
    peak = round(review['window'][0] + phase.index(1)/HZ, 1)
    low, high = review['turn']
    stats['peak'] = peak
    stats['peakInWindow'] = low <= peak <= high
    if pair:
        spec = {k: review[k] for k in ('family', 'axis', 'range', 'side', 'directions')}
        start_time = review['window'][0]
        spec['contactFrames'] = [round((t-start_time)*HZ) for t in review['contact']]
        spec['inspectFrame'] = round((review['inspect']-start_time)*HZ)
        lo, hi = spec['contactFrames']
        if not (0 <= lo <= spec['inspectFrame'] <= hi < selected):
            raise ValueError('Contact window outside clip')
        if 'stretchGroup' in review:
            spec['stretchGroup'] = review['stretchGroup']
        spec.update(phase=phase, contactModel='illustrative', force=None)
        return stats, spec, points
    stats['endpointsNearStart'] = max(phase[0], phase[-1]) <= .25
    spec = {k: review[k] for k in ('family', 'axis', 'range', 'grip', 'palm', 'side', 'directions')}
    spec.update(phase=phase, weight='track' in review)
    return stats, spec, points


def main():
    sources = [json.loads(line) for line in (ROOT / 'sources.jsonl').read_text().splitlines()]
    records = {s['id']: s for s in sources}
    review = json.loads((ROOT / 'review.json').read_text())
    hashes = [s['sha256'] for s in sources if s['status'] in ('mapped', 'paired_demo')]
    if len(set(hashes)) != len(hashes) or len(hashes) != len(review):
        raise ValueError('Review the unique clips')
    for s in sources:
        if s['status'] == 'duplicate' and s['sha256'] != records[s['duplicateOf']]['sha256']:
            raise ValueError('Invalid duplicate')
    task = CACHE / 'hand.task'
    if sha(task) != MODEL:
        raise ValueError('Check the Hand Landmarker model')
    vision = mp.tasks.vision
    options = vision.HandLandmarkerOptions(
        base_options=mp.tasks.BaseOptions(model_asset_path=str(task)), num_hands=2)
    motions, results, cases = {}, {}, []
    with vision.HandLandmarker.create_from_options(options) as detector:
        for key, rec in review.items():
            src = records[key]
            stats, motion, points = sample(src, rec, detector)
            if (motion['axis'] == 'pair') != (src['status'] == 'paired_demo'):
                raise ValueError('Review status mismatch ' + key)
            results[key] = stats
            motions[key] = motion
            item = {k: rec[k] for k in ('name', 'window', 'note', 'pose')}
            item.update(id=key, source=src['url'], provider=src['provider'], points=points,
                        turn=rec.get('turn'), signal=rec.get('signal'), stats=stats)
            if motion['axis'] == 'pair':
                item.update(site=rec['site'], contact=rec['contact'])
            if 'track' in rec:
                interval, _, _, _, marks = rec['check']
                item['reference'] = dict(step=round(interval*HZ), values=curve(-np.array(marks)))
            cases.append(item)
            print(key, stats, flush=True)
    data = dict(hz=HZ, publish=False, units='illustrative_degrees', motions=motions)
    for name, value in [('motions', data), ('results', results)]:
        (ROOT / (name+'.json')).write_text(json.dumps(value, indent=2)+'\n')
    payload = json.dumps(dict(**data, cases=cases), ensure_ascii=False, separators=(',', ':'))
    (ROOT / 'pilot-data.js').write_text('// Generated by analyze.py\nconst pilot = '+payload+'\n')


if __name__ == '__main__':
    main()
