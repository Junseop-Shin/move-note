'use strict'
const layerLabels = {
  muscle:'근육', bone:'뼈', tooth:'치아', disk:'추간판', support:'인대·막 등', cartilage:'연골', tendon:'힘줄 등'
}
const anatomyTerms = new Map(`
hyoid bone|목뿔뼈|설골
hip bone|볼기뼈|골반 무명골
atlas|첫째 목뼈 C1|경추 환추
axis|둘째 목뼈 C2|경추 축추
ethmoid|벌집뼈|사골
frontal bone|이마뼈|전두골 두개골
clavicle|빗장뼈|쇄골 어깨
calcaneus|발꿈치뼈|종골 발목
capitate|알머리뼈|유두골 손목
cuboid bone|입방뼈|입방골 발
femur|넙다리뼈|대퇴골 허벅지
fibula|종아리뼈|비골
hamate|갈고리뼈|유구골 손목
humerus|위팔뼈|상완골 어깨 팔꿈치
inferior nasal concha|아래코선반
intermediate cuneiform bone|중간쐐기뼈|발
lacrimal bone|눈물뼈
sesamoid bone of foot|발의 종자뼈
lateral cuneiform bone|가쪽쐐기뼈|발
lunate|반달뼈|월상골 손목
maxilla|위턱뼈|상악골
medial cuneiform bone|안쪽쐐기뼈|발
nasal bone|코뼈
palatine bone|입천장뼈
parietal bone|마루뼈|두정골 두개골
patella|무릎뼈|슬개골
pisiform|콩알뼈|손목
radius|노뼈|요골 아래팔 팔꿈치
scaphoid|손배뼈|주상골 손목
scapula|어깨뼈|견갑골 날개뼈 등
talus|목말뼈|거골 발목
temporal bone|관자뼈|측두골 두개골
tibia|정강뼈|경골 무릎 정강이
trapezium|큰마름뼈|손목
trapezoid|작은마름뼈|손목
triquetral|세모뼈|손목
ulna|자뼈|척골 팔꿈치 아래팔
zygomatic bone|광대뼈
mandible|아래턱뼈|하악골
navicular bone of foot|발배뼈|주상골
occipital bone|뒤통수뼈|후두골 두개골
sacrum|엉치뼈|천골 골반 허리
sphenoid bone|나비뼈
vomer|보습뼈
manubrium|복장뼈자루|흉골
body of sternum|복장뼈 몸통|흉골 가슴
xiphoid process|칼돌기|검상돌기 흉골
inferior oblique|아래빗근|눈
inferior rectus|아래곧은근|눈
lateral rectus|가쪽곧은근|눈
levator palpebrae superioris|위눈꺼풀올림근
medial rectus|안쪽곧은근|눈
superior oblique|위빗근|눈
superior rectus|위곧은근|눈
abductor digiti minimi of foot|새끼발가락벌림근
flexor digiti minimi brevis of foot|짧은새끼발가락굽힘근
opponens digiti minimi of foot|새끼발가락맞섬근
abductor hallucis|엄지발가락벌림근
adductor brevis|단내전근|허벅지
adductor longus|장내전근|허벅지
adductor magnus|대내전근|허벅지
adductor minimus|소내전근|허벅지
extensor digitorum longus|긴발가락폄근
extensor hallucis brevis|짧은엄지발가락폄근
extensor hallucis longus|긴엄지발가락폄근
fibularis brevis|짧은종아리근
fibularis longus|긴종아리근
fibularis tertius|셋째종아리근
flexor accessorius|발바닥네모근
flexor digitorum brevis|짧은발가락굽힘근
flexor digitorum longus|긴발가락굽힘근
flexor hallucis longus|긴엄지발가락굽힘근
gemellus inferior|아래쌍둥이근
gemellus superior|위쌍둥이근
gluteus maximus|대둔근|큰볼기근 엉덩이 골반
gluteus medius|중둔근|중간볼기근 엉덩이 골반
gluteus minimus|소둔근|작은볼기근 엉덩이 골반
gracilis|박근|두덩정강근
iliacus|장골근|엉덩근 장요근
obturator externus|바깥폐쇄근
obturator internus|속폐쇄근
pectineus|치골근|두덩근
piriformis|이상근|궁둥구멍근 엉덩이
plantaris|족저근|장딴지빗근
popliteus|오금근|무릎
psoas major|대요근|큰허리근 장요근
quadratus femoris|대퇴방형근|넙다리네모근
sartorius|봉공근|넙다리빗근 허벅지
semimembranosus|반막근|햄스트링 허벅지
semitendinosus|반건양근|햄스트링 허벅지
soleus|가자미근|종아리
tensor fasciae latae|대퇴근막장근|허벅지
tibialis anterior|전경골근|앞정강근 정강이
tibialis posterior|후경골근|뒤정강근
coccygeus|꼬리근
external anal sphincter|바깥항문조임근
external intercostal muscle|바깥갈비사이근|외늑간근
external oblique|외복사근|배바깥빗근 복부
innermost intercostal muscle|맨속갈비사이근
internal intercostal muscle|속갈비사이근
pectoralis minor|소흉근|작은가슴근
serratus anterior|전거근|앞톱니근
subclavius|빗장밑근
transversus thoracis|가슴가로근
abductor digiti minimi of hand|새끼손가락벌림근
flexor pollicis brevis|짧은엄지굽힘근
flexor digiti minimi brevis of hand|짧은새끼손가락굽힘근
extensor carpi ulnaris|자쪽손목폄근
flexor digitorum superficialis|얕은손가락굽힘근
opponens digiti minimi of hand|새끼손가락맞섬근
abductor pollicis brevis|짧은엄지벌림근
abductor pollicis longus|긴엄지벌림근
anconeus|팔꿈치근
brachialis|상완근|위팔근
brachioradialis|상완요골근|위팔노근
coracobrachialis|오훼완근|부리위팔근
extensor carpi radialis brevis|짧은노쪽손목폄근
extensor carpi radialis longus|긴노쪽손목폄근
extensor digiti minimi|새끼폄근
extensor digitorum|손가락폄근
extensor indicis|집게폄근
extensor pollicis brevis|짧은엄지폄근
extensor pollicis longus|긴엄지폄근
flexor carpi radialis|노쪽손목굽힘근
flexor digitorum profundus|깊은손가락굽힘근
flexor pollicis longus|긴엄지굽힘근
infraspinatus muscle|극하근|가시아래근 어깨 회전근개
opponens pollicis|엄지맞섬근
palmaris longus|긴손바닥근
pronator quadratus|네모엎침근
subscapularis|견갑하근|어깨밑근 회전근개
supinator|뒤침근
supraspinatus|극상근|가시위근 어깨 회전근개
teres major|대원근|큰원근 어깨
teres minor|소원근|작은원근 어깨 회전근개
lumbar rotator|허리돌림근
cervical rotator|목돌림근
thoracic rotator|등돌림근
iliocostalis cervicis|목엉덩갈비근|장늑근 척추기립근
iliocostalis lumborum|허리엉덩갈비근|장늑근 척추기립근
iliocostalis thoracis|등엉덩갈비근|장늑근 척추기립근
levator scapulae|견갑거근|어깨올림근 목
longissimus capitis|머리가장긴근|최장근 척추기립근
longissimus cervicis|목가장긴근|최장근 척추기립근
longissimus thoracis|등가장긴근|최장근 척추기립근
rhomboid major|대능형근|큰마름근 등
rhomboid minor|소능형근|작은마름근 등
semispinalis capitis|머리반가시근
semispinalis cervicis|목반가시근
semispinalis thoracis|등반가시근
serratus posterior inferior|아래뒤톱니근
serratus posterior superior|위뒤톱니근
spinalis|가시근|극근 척추기립근
spinalis thoracis|등가시근|극근 척추기립근
splenius capitis|머리널판근|두판상근
splenius cervicis|목널판근|경판상근
lateral lumbar intertransversarius|가쪽허리가로돌기사이근
medial lumbar intertransversarius|안쪽허리가로돌기사이근
interspinalis thoracis|등가시사이근
digastric|두힘살근
platysma|넓은목근
geniohyoid|턱끝목뿔근
longus capitis|긴머리근
mylohyoid|턱목뿔근
obliquus capitis inferior|아래머리빗근
obliquus capitis superior|위머리빗근
omohyoid|어깨목뿔근
rectus capitis anterior|앞머리곧은근
rectus capitis posterior major|큰뒤머리곧은근
rectus capitis posterior minor|작은뒤머리곧은근
rectus capitis lateralis|가쪽머리곧은근
scalenus anterior|전사각근|앞목갈비근
scalenus medius|중사각근|중간목갈비근
scalenus posterior|후사각근|뒤목갈비근
sternocleidomastoid|흉쇄유돌근|목빗근
sternohyoid|복장목뿔근
sternothyroid|복장방패근
stylohyoid|붓목뿔근
thyrohyoid|방패목뿔근
genioglossus|턱끝혀근
hyoglossus|목뿔혀근
inferior pharyngeal constrictor|아래인두수축근
levator veli palatini|입천장올림근
middle pharyngeal constrictor|중간인두수축근
palatopharyngeus|입천장인두근
salpingopharyngeus|귀인두관인두근
stylopharyngeus|붓인두근
superior pharyngeal constrictor|위인두수축근
tensor veli palatini|입천장긴장근
uvular muscle|목젖근
lateral crico-arytenoid|가쪽반지모뿔근
oblique arytenoid|빗모뿔근
posterior crico-arytenoid|뒤반지모뿔근
thyro-arytenoid|방패모뿔근
vocalis|성대근
transverse arytenoid|가로모뿔근
diaphragm|가로막|횡격막
rectus femoris|대퇴직근|넙다리곧은근 대퇴사두근 허벅지 무릎
vastus intermedius|중간광근|대퇴사두근 허벅지
vastus lateralis|외측광근|대퇴사두근 허벅지
vastus medialis|내측광근|대퇴사두근 허벅지
abdominal part of pectoralis major|대흉근 · 복부|큰가슴근
iliococcygeus|엉덩꼬리근
pubococcygeus|두덩꼬리근
puborectalis|두덩곧창자근
sternocostal part of pectoralis major|대흉근 · 흉늑부|큰가슴근
acromial part of deltoid|삼각근 · 견봉부|어깨세모근 중간
clavicular part of deltoid|삼각근 · 쇄골부|어깨세모근 앞
spinal part of deltoid|삼각근 · 견갑극부|어깨세모근 뒤
transverse part of trapezius|승모근 · 중부|등세모근 어깨
inferior oblique part of longus colli|긴목근 · 아래빗부분
superior oblique part of longus colli|긴목근 · 위빗부분
vertical intermediate part of longus colli|긴목근 · 수직부분
aryepiglotticus|모뿔후두덮개근
oblique part of cricothyroid|반지방패근 · 빗부분
straight part of cricothyroid|반지방패근 · 곧은부분
ascending part of trapezius|승모근 · 하부|등세모근 어깨
descending part of trapezius|승모근 · 상부|등세모근 어깨 목
set of levatores costarum breves|짧은갈비올림근 무리
set of levatores costarum longi|긴갈비올림근 무리
set of dorsal interossei of hand|손등뼈사이근 무리
set of lumbricals of hand|손의 벌레근 무리
set of palmar interossei of hand|손바닥뼈사이근 무리
set of anterior cervical intertransversarii|앞목가로돌기사이근 무리
set of interspinales lumborum|허리가시사이근 무리
set of interspinales cervicis|목가시사이근 무리
set of posterior cervical intertransversarii|뒤목가로돌기사이근 무리
clavicular part of pectoralis major|대흉근 · 쇄골부|큰가슴근
short head of biceps brachii|상완이두근 · 단두|위팔두갈래근
long head of biceps brachii|상완이두근 · 장두|위팔두갈래근
long head of triceps brachii|상완삼두근 · 장두|위팔세갈래근
medial head of triceps brachii|상완삼두근 · 내측두|위팔세갈래근
lateral head of triceps brachii|상완삼두근 · 외측두|위팔세갈래근
humeral head of pronator teres|원엎침근 · 위팔갈래
ulnar head of pronator teres|원엎침근 · 자갈래
humeral head of flexor carpi ulnaris|자쪽손목굽힘근 · 위팔갈래
ulnar head of flexor carpi ulnaris|자쪽손목굽힘근 · 자갈래
lateral head of flexor hallucis brevis|짧은엄지발가락굽힘근 · 가쪽
lateral head of gastrocnemius|비복근 · 외측두|장딴지근 종아리
long head of biceps femoris|대퇴이두근 · 장두|햄스트링 허벅지
medial head of flexor hallucis brevis|짧은엄지발가락굽힘근 · 안쪽
medial head of gastrocnemius|비복근 · 내측두|장딴지근 종아리
oblique head of adductor hallucis|엄지발가락모음근 · 빗갈래
short head of biceps femoris|대퇴이두근 · 단두|햄스트링 허벅지
transverse head of adductor hallucis|엄지발가락모음근 · 가로갈래
oblique head of adductor pollicis|엄지모음근 · 빗갈래
superficial head of flexor pollicis brevis|짧은엄지굽힘근 · 얕은갈래
transverse head of adductor pollicis|엄지모음근 · 가로갈래
interosseous membrane of leg|종아리뼈사이막
interosseous membrane of forearm|아래팔뼈사이막
long plantar ligament|긴발바닥인대
stylohyoid ligament|붓목뿔인대
iliotibial tract|장경인대|엉덩정강근막띠 허벅지
tendon of levator palpebrae superioris|위눈꺼풀올림근 힘줄
tendinous arch of levator ani|항문올림근 힘줄활
intermediate tendon|중간힘줄
calcaneal tendon|아킬레스건|발꿈치힘줄 발목
common tendinous ring|온힘줄고리
`.trim().split('\n').map(line => {
  const [name, ko, aliases=''] = line.split('|')
  return [name, [ko, aliases]]
}))
const ordinals = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth'.split(' ')
function translatePart(name) {
  if (anatomyTerms.has(name)) return anatomyTerms.get(name)
  const digits = {
    'big toe':'엄지발가락','second toe':'둘째발가락','third toe':'셋째발가락','fourth toe':'넷째발가락','little toe':'새끼발가락',
    thumb:'엄지손가락','index finger':'집게손가락','middle finger':'가운데손가락','ring finger':'약손가락','little finger':'새끼손가락'
  }
  const [which, finger] = name.split(' phalanx of ')
  if (finger) return [digits[finger] + ' ' + ({proximal:'첫마디뼈',middle:'중간마디뼈',distal:'끝마디뼈'})[which], '']
  if (name.endsWith(' tooth')) {
    const kind = {'first molar':'첫째큰어금니','second molar':'둘째큰어금니','first premolar':'첫째작은어금니','second premolar':'둘째작은어금니','central incisor':'안쪽앞니','lateral incisor':'가쪽앞니',canine:'송곳니'}
    return [(name.startsWith('upper') ? '위턱 ' : '아래턱 ') + kind[name.replace(/^(upper|lower) |secondary | tooth$/g,'')], '영구치']
  }
  if (name.startsWith('intervertebral disk')) {
    const vertebra = name.split(' of ')[1]
    return [vertebra ? translatePart(vertebra)[0] + ' 추간판' : '추간판', '디스크 척추']
  }
  const number = ordinals.indexOf(name.split(' ')[0])+1
  const type = name.slice(name.indexOf(' ')+1)
  const spine = {'lumbar vertebra':['허리뼈 L','요추'],'cervical vertebra':['목뼈 C','경추'],'thoracic vertebra':['등뼈 T','흉추']}
  if (spine[type]) return [spine[type][0]+number,spine[type][1]+' 척추']
  const numbered = {'metacarpal bone':'손허리뼈','metatarsal bone':'발허리뼈',rib:'갈비뼈','costal cartilage':'갈비연골','lumbrical of foot':'발의 벌레근','plantar interosseous of foot':'발바닥뼈사이근'}
  return [number+'번 '+numbered[type], '']
}
function labelPart(part) {
  const [ko, aliases] = translatePart(part.name.replace(/\b(left|right) /g,''))
  const side = part.sideReview ? '' : /\bleft\b/.test(part.name) ? '왼쪽 ' : /\bright\b/.test(part.name) ? '오른쪽 ' : ''
  const title = side + ko + (part.sideReview ? ' · 좌우 확인 필요' : '')
  return { title, search:[title,aliases,part.sideReview ? part.name.replace(/\b(left|right) /g,'') : part.name,part.id,part.bp,part.file,part.alternate,layerLabels[part.layer]].join(' ').toLowerCase() }
}
