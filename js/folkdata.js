// 주민: 누가 어떻게 생겼고 무슨 말을 하는가
// 생김새: [머리 모양, 머리색, 모자, 모자색, 옷, 윗옷색, 아래옷색, 덧붙임, 손에 든 것, 키]
const J = (name, look, ...say) => ({ name, look, say });
export const JOBS = {
  // 등불 마을
  fisher: J('어부 만수', ['short', '#5a5048', 'straw', '#d9b96a', 'apron', '#4f7f9a', '#3a4a5a', 'beard', 'rod', 1.04], '오늘은 물때가 좋아. 이런 날은 말소리도 낮춰야 해.', '부두 끝에서 바다를 오래 보면, 고기가 아니라 마음이 낚여.', '배 이름? 「다음에」야. 매일 다음에 고친다고 해서.'),
  baker: J('빵집 수아', ['bun', '#8a5a34', 'chef', '#ffffff', 'apron', '#f0b8a0', '#a8604a', 'cheeks', 'bread', .96], '방금 나온 빵이야. 겉은 바삭하고 속은 구름이지.', '새벽 네 시에 일어나. 반죽은 기다려 주지 않거든.', '못난 빵이 제일 맛있어. 내가 몰래 먹어 봐서 알아.'),
  inn: J('여관 주인 오덕', ['old', '#b8b0a8', '', '', 'apron', '#7a4a3a', '#4a3a34', 'stache', 'lantern', 1.02], '빈방 있어. 바다 보이는 방은 코 고는 손님 옆방이고.', '등대 불이 켜지면 저녁 장사 시작이야.', '짐은 여기 둬. 도둑은 없어. 갈매기는 있고.'),
  artist: J('화가 루', ['bob', '#3a2a3a', 'beret', '#c9404a', 'dress', '#3f4f7a', '#2f3a5a', 'scarf', 'brush', .97], '이 마을은 해 질 녘에 색이 제일 많아져.', '움직이지 마! 아니야, 그냥 해 본 말이야. 화가 같잖아.', '파랑이 모자라. 바다를 너무 많이 그렸어.'),
  potter: J('도공 한별', ['pony', '#4a3428', 'bandana', '#b9653f', 'apron', '#d8c4a0', '#7a5a44', 'cheeks', '', 1], '흙은 거짓말을 못 해. 손이 떨리면 그릇도 떨려.', '깨진 그릇은 화분으로 쓰면 돼. 끝난 게 아니야.', '가마 앞은 한겨울에도 여름이야.'),
  florist: J('꽃집 나리', ['long', '#c98a4a', 'flower', '#f08fb0', 'dress', '#f4e0c8', '#8fb58a', 'cheeks', 'flowers', .95], '꽃말은 내가 지어. 이건 "점심 먹었어?"야.', '물은 아침에. 낮에 주면 꽃이 깜짝 놀라.', '골목 화분은 전부 내가 놨어. 세어 봐, 서른 개쯤.'),
  mom: J('세 아이 엄마 은주', ['bun', '#3f2f28', '', '', 'dress', '#d98a6a', '#8a5a4a', '', 'basket', .98], '우리 애들 못 봤어? 셋인데, 지금은 하나도 안 보이네.', '들어온 김에 앉아. 국이 많아.', '조용하면 더 무서워. 뭔가 하고 있다는 뜻이거든.'),
  pianist: J('피아노 선생 윤', ['short', '#2b2b33', '', '', 'coat', '#2f3a4a', '#22262f', 'glasses', 'scroll', 1.03], '파도 소리는 대체로 내림 마장조야.', '연습은 하루에 세 번. 밥처럼.', '틀린 음도 자신 있게 치면 재즈가 돼.'),
  sailor: J('항해사 마린', ['braid', '#b8864a', 'captain', '#f4f4f0', 'coat', '#2f5573', '#e8e2d4', 'scarf', 'scroll', 1.02], '저 하늘의 둥근 것들, 다 갈 수 있는 땅이야. 넌 배가 있잖아?', '지도에 물음표가 보이면 발이 간질거리지 않아?', '파도별 물결은 이 바다 두 배야. 멀미약 챙겨.'),
  kid1: J('꼬마 동이', ['curly', '#6a4428', '', '', 'shirt', '#f0b840', '#3f6f9a', 'cheeks', 'balloon', .68], '너 로봇이야? 사람이야? 둘 다야?', '난 등대까지 숨 안 쉬고 뛰어 봤어. 거의.', '비밀인데, 지붕 위에 올라가면 안 된대. 너무 재밌어서.'),
  granny: J('할머니 순례', ['bun', '#d8d4d0', '', '', 'dress', '#8a6a9a', '#5a4a6a', 'glasses hunch', 'cane', .84], '아이고, 머리가 참 동그랗네. 밥은 먹었고?', '나 젊을 때는 여기가 다 바다였어. 마을이 솟아올랐지.', '계단이 백 개야. 매일 세는데 매일 달라.'),
  keeper: J('등대지기 도울', ['old', '#e0dcd4', 'captain', '#3a4658', 'coat', '#3a4f6a', '#2f3a48', 'beard', 'lantern', 1.05], '이 불은 돌아올 사람을 위한 거야. 떠난 사람이 아니라.', '위층에 올라가면 난간으로 나갈 수 있어. 바람 조심하고.', '불씨를 이어 여기까지 온 사람은 네가 몇 번째더라.'),
  // 왕의 성
  guard: J('근위병 철우', ['short', '#4a3a30', 'helmet', '#aab2be', 'armor', '#9aa2ae', '#9a3a34', '', 'spear', 1.1], '멈춰. …그래, 계속 가.', '움직이면 안 되는데 코가 간지러워. 네가 좀…', '몬스터가 성문을 넘은 적은 없어. 내가 있으니까.'),
  smith: J('대장장이 무쇠', ['none', '', 'bandana', '#9a3a34', 'apron', '#8a6a4a', '#3a3430', 'beard big', 'hammer', 1.1], '쇠는 뜨거울 때 쳐야 해. 사람은 식었을 때 말 걸고.', '네 검, 장난감처럼 보여도 잘 벼렸더군. 세 번째가 제일 세.', '불똥 튀면 점프해.'),
  barkeep: J('선술집 로라', ['long', '#9a4a2a', '', '', 'dress', '#5a7a5a', '#3a4a3a', 'cheeks', 'tray', 1.02], '모험가는 첫 잔이 공짜야. 포도 주스지만.', '벽에 걸린 뿔은 건드리지 마. 전 남편이 아끼던 거야.', '소문 들었어? 유적 근처 바위가 밤마다 자리를 바꾼대.'),
  alchemist: J('연금술사 보리스', ['long', '#c8c4d8', 'wizard', '#5a4a8a', 'robe', '#5a4a8a', '#3a2f5a', 'beard glasses', 'staff', 1.04], '초록 연기는 안전해. 보라색이면 뛰어.', '납을 금으로? 아니, 감자를 더 맛있는 감자로 바꾸는 중이야.', '젤리뿔의 젤리는 끓이면 레몬 맛이 나.'),
  knight: J('기사 세린', ['bob', '#d8b46a', '', '', 'armor', '#b8c0cc', '#3f6473', 'cape', 'sword', 1.05], '검은 팔이 아니라 발로 휘두르는 거야. 대시하면서 베어 봐.', '적이 움츠리면 곧 덤벼. 그때 옆으로 빠져.', '내 말은 마구간에 있어. 게으른 편이지.'),
  tailor: J('재단사 피오', ['short', '#6a5a7a', 'tophat', '#3a2f3f', 'coat', '#7a3b4a', '#2f2a34', 'stache glasses', '', .99], '그 목도리, 바람을 아는 재단이군.', '왕비님 드레스에 몽실이 털 이백 뭉치가 들어갔어. 다 주운 거야.', '단추 하나가 사람을 바꾸지. 정말이야.'),
  farmer: J('농부 덕배', ['short', '#7a5a3a', 'straw', '#e0c070', 'shirt', '#a86a4a', '#4f6a8a', 'cheeks', 'fork', 1.03], '양들이 구름을 닮은 게 아니라 구름이 양을 닮은 거야.', '젤리뿔이 배추를 먹어. 뿔로 콕 찍어서.', '비 오는 날은 쉬는 날. 그래서 비가 좋아.'),
  scribe: J('필경사 미오', ['bob', '#2f2a3a', '', '', 'robe', '#8a7a5a', '#5a4f3a', 'glasses', 'book', .93], '쉿. 글자가 놀라.', '이 나라 역사는 삼백 권이야. 그중 이백 권은 왕의 점심 메뉴.', '네 이름도 적어 둘게. 철자는 동그라미로.'),
  bard: J('음유시인 릴로', ['curly', '#c96a3a', 'feather', '#3f8a6a', 'tunic', '#3f8a6a', '#8a5a3a', 'scarf', 'lute', .98], '너에 대한 노래를 만들었어. 제목은 「동그란 머리」.', '박수는 공짜야. 아끼지 마.', '슬픈 노래는 비 오는 날 값이 올라.'),
  king: J('국왕 도르곤', ['old', '#e8e4dc', 'crown', '#e0b040', 'robe', '#9a2f34', '#7a262c', 'beard cape big', 'scepter', 1.12], '오, 별에서 온 손님이군. 편히 앉게. 의자는 내 것뿐이지만.', '왕의 일은 대부분 듣는 것이라네. 오늘은 배추 이야기를 세 시간 들었지.', '첨탑에 오르면 내 나라가 둥글다는 걸 알게 될 걸세.'),
  queen: J('왕비 엘라노', ['long', '#e0b46a', 'tiara', '#e0b040', 'dress', '#3f6f9a', '#2f5573', 'cape', 'fan', 1.03], '폐하가 배추 이야기를 하시던가요? 벌써 네 번째랍니다.', '성벽 위를 걷는 걸 좋아해요. 계단은 안뜰 양쪽에 있어요.'),
  jester: J('광대 팝', ['none', '', 'jester', '#d9404a', 'tunic', '#3f8a9a', '#d9404a', 'cheeks', '', .9], '왜 탑은 높을까? 낮으면 지하실이니까!', '안 웃네. 좋아, 바닥이 둥근 행성에서 넘어지면 어디까지 굴러갈까?'),
  // 서리
  grandma: J('벽난로 할머니', ['bun', '#e8e6e4', 'bonnet', '#b8433a', 'dress', '#8a4a4a', '#5a3a3a', 'glasses hunch scarf', 'cane', .84], '불 가까이 와. 쇠로 된 아이는 빨리 식잖니.', '눈 오는 소리 들리니? 아무 소리도 안 나는 그 소리.', '양말은 두 겹. 사랑은 세 겹.'),
  sledder: J('썰매장이 얀', ['pony', '#b88a4a', 'beanie', '#3f7fc0', 'coat', '#3f6f9a', '#4a4038', 'scarf cheeks', '', 1.03], '썰매는 내려가는 물건이 아니야. 올라갈 핑계지.', '설산 꼭대기에서 여기까지 이십 초. 기록은 내 염소가 갖고 있어.'),
  cheeser: J('치즈 장인 브리', ['braid', '#e0c070', 'bonnet', '#f4f0e0', 'apron', '#e0c890', '#6a7a9a', 'cheeks', 'cheese', .97], '이건 삼 년, 저건 오 년. 저 구석 건… 묻지 마.', '구멍은 공짜로 넣어 줘.'),
  dollmaker: J('인형사 노엘', ['bob', '#8a8a9a', '', '', 'coat', '#6a4a6a', '#3a3040', 'glasses scarf', 'doll', .96], '밤에 얘네가 자리를 바꾸는 것 같아. 기분 탓이겠지?', '너를 닮은 인형을 만들었어. 머리가 커서 자꾸 넘어져.'),
  hunter: J('사냥꾼 그렌', ['long', '#5a4030', 'fur', '#8a6a4a', 'coat', '#6a5a40', '#3f342a', 'beard big', 'bow', 1.1], '서리늑대는 혼자 안 다녀. 하나가 보이면 셋을 세.', '뿔은 주운 거야. 난 사진만 찍어. 사냥꾼은 별명이고.'),
  stargazer: J('별지기 시리', ['long', '#3a3a5a', 'hood', '#3f4a7a', 'robe', '#3f4a7a', '#2a3054', 'scarf', 'lantern', .99], '저기 붉은 별 보여? 땅이 아직 뜨거운 곳이야.', '별은 밤에 나오는 게 아니라 낮에 숨는 거야.'),
  bellmaker: J('종장이 보그', ['none', '', 'miner', '#7a6a5a', 'apron', '#6a5a5a', '#3a3438', 'stache big', 'hammer', 1.06], '종은 귀가 아니라 배로 듣는 거야. 둥… 느껴져?', '대성당 종에 금이 갔는데, 그 소리가 더 좋아서 안 고쳐.'),
  bellringer: J('종지기 오노', ['short', '#8a7a6a', 'hood', '#5a5a6a', 'robe', '#6a6a7a', '#4a4a58', 'hunch', 'bell', .94], '하루 네 번 종을 쳐. 세 번은 시간, 한 번은 내 기분.', '색유리는 아침엔 바닥에, 저녁엔 천장에 그림을 그려.'),
  nun: J('성가대 아그네스', ['none', '', 'veil', '#3a3f54', 'robe', '#4a5068', '#3a3f54', 'cheeks', 'book', .95], '노래 연습 중이야. 높은 음은 천장이 대신 불러 줘.', '촛불 하나 켜고 가. 누구 생각이 나면.'),
  kidsnow: J('꼬마 유키', ['bob', '#c8a070', 'beanie', '#d9404a', 'coat', '#d9607a', '#5a4a5a', 'scarf cheeks', 'snowball', .67], '받아라! …농담이야. 이건 간식용 눈이야.', '펭귄이 나보다 미끄럼을 잘 타. 불공평해.'),
  // 황금 궁전
  weaver: J('양탄자 장수 자한', ['short', '#2b2420', 'turban', '#c9404a', 'robe', '#e0c890', '#a8643a', 'beard', 'carpet', 1.02], '이 양탄자는 난다네. …바람 불 때만.', '무늬마다 이야기가 있지. 이건 길 잃은 낙타 이야기야.', '값은 반값! 원래 값은 비밀!'),
  spicer: J('향신료 상인 라일라', ['long', '#2f2226', 'veil', '#e0803a', 'dress', '#c9503a', '#7a2f3a', '', 'sack', .98], '빨강은 맵고 노랑은 향긋해. 보라는… 아직 아무도 몰라.', '재채기하면 한 숟갈 사야 돼. 규칙이야.'),
  teaman: J('찻집 주인 유수프', ['old', '#c8c0b4', 'turban', '#f4ead0', 'robe', '#5a8a8a', '#3a5a5a', 'beard', 'tray', 1], '급한 사람은 차를 못 마셔. 앉아.', '사막에서 길을 잃으면 그림자를 따라가지 말고 냄새를 따라가.'),
  glazier: J('유리장이 나디르', ['short', '#3a2c24', 'bandana', '#2f8f9a', 'apron', '#d9a868', '#5a4030', 'stache', '', 1.04], '모래가 불을 만나면 빛을 기억해. 그게 유리야.', '조심! …늦었네. 괜찮아, 또 불면 돼.'),
  seer: J('점성술사 제나', ['long', '#4a3a6a', 'veil', '#6a4a9a', 'robe', '#5a3f8a', '#3a2a5a', '', 'orb', 1], '네 앞날이 보여. 오늘… 점프를 아주 많이 하겠어.', '별자리 이름은 내가 붙였어. 저건 「앉은 낙타」.'),
  cameleer: J('낙타지기 오마르', ['curly', '#2b2420', 'turban', '#e0d0a0', 'tunic', '#a87a4a', '#6a4a34', 'stache', 'staff', 1.05], '낙타는 기억력이 좋아. 특히 누가 밥을 늦게 줬는지.', '모래가 움찔거리면 뛰어. 전갈이야.'),
  fruiter: J('과일 장수 수마야', ['braid', '#2b2226', 'bandana', '#e0a83a', 'dress', '#3f8a6a', '#2f5f4a', 'cheeks', 'basket', .97], '하나 사면 하나 더! 두 개 사면 들고 가기 힘들지!', '잘 익은 건 두드리면 둥둥 소리가 나. 네 머리처럼.'),
  queeno: J('사막의 여왕 샤리', ['long', '#1f1a20', 'crown', '#e6ac3a', 'dress', '#a8303a', '#7a2030', 'cape', 'scepter', 1.05], '어서 와. 이 분수의 물은 지하 백 걸음에서 올라온단다.', '금은 먹을 수 없지. 그래서 난 우물을 더 팠어.'),
  guardo: J('궁전 수비대', ['short', '#2b2420', 'turban', '#2f8f9a', 'armor', '#d9a93f', '#2f6f7a', 'stache', 'spear', 1.09], '신발의 모래는 털고 들어와.', '탑은 네 개, 계단은 팔백 개. 교대 시간이 제일 길어.'),
  dancer: J('무희 미나', ['pony', '#2f2226', 'tiara', '#e6ac3a', 'dress', '#2f9a9c', '#1f6f78', 'scarf', '', .98], '발끝으로 모래에 그림을 그려. 바람이 지우면 또 추고.', '같이 출래? 점프만 해도 반은 춤이야.'),
  oudist: J('악사 카심', ['curly', '#2b2420', '', '', 'robe', '#8a5a9a', '#5a3a6a', 'beard', 'lute', 1], '줄이 열한 개야. 하나는 짝이 없어. 그래서 제일 슬퍼.'),
  kidsand: J('꼬마 사미', ['short', '#2b2420', 'turban', '#f4ead0', 'shirt', '#e0a83a', '#a8643a', 'cheeks', '', .67], '미어캣이 나한테 인사했어! 진짜야! 두 발로!', '피라미드 꼭대기에서 미끄럼 타면 바지가 없어져.'),
  // 꽃비 궁궐
  teacher: J('훈장 송암', ['topknot', '#d8d4cc', 'gat', '#22242a', 'hanbokM', '#f0ece0', '#e4dccb', 'beard', 'fan', 1], '배우고 때때로 익히면… 그다음이 뭐였더라. 허허.', '글씨는 마음의 걸음걸이니라. 네 걸음은 통통 튀는구나.'),
  teamaster: J('다인 소하', ['bun', '#2f2a2c', '', '', 'hanbokF', '#cfe0d4', '#7a9a8a', '', 'tray', .97], '첫 잔은 향으로, 둘째 잔은 빛깔로, 셋째 잔은 배로.', '꽃잎이 찻잔에 앉으면 그날은 좋은 날이에요.'),
  herbalist: J('약방 허 의원', ['topknot', '#6a6460', 'gat', '#2b2b30', 'hanbokM', '#8a9a7a', '#d8d0bc', 'stache glasses', 'mortar', .99], '혈색이 좋군. 쇠라서 그런가.', '쓴 약은 꿀을 타지 않소. 대신 이야기를 타 주지.'),
  potterk: J('사기장 달래', ['bun', '#3a3030', 'bandana', '#f0ece0', 'hanbokF', '#c98a6a', '#6a5a50', 'cheeks', '', .98], '달항아리는 일부러 조금 찌그러뜨려. 달도 매일 다르잖아.'),
  lady: J('안방마님 연', ['bun', '#22222a', 'pin', '#e0b050', 'hanbokF', '#f0c0cc', '#5a4a7a', '', 'fan', .99], '문지방 밟지 말고 들어오렴. …벌써 밟았구나.', '장독대 뒤에 고양이가 새끼를 낳았단다.'),
  cook: J('수라간 막동', ['topknot', '#3a302c', 'bandana', '#a8404a', 'hanbokM', '#d8c8a0', '#8a7a6a', 'cheeks big', 'ladle', 1.03], '간 좀 봐 줘. …너 혀가 있던가?', '떡은 식기 전에, 비밀은 퍼지기 전에.'),
  painterk: J('화공 윤슬', ['pony', '#2b2b33', '', '', 'hanbokM', '#a8c0d4', '#6a7a90', '', 'brush', .99], '산을 그릴 땐 산을 안 그려. 안개를 그리지.'),
  bowyer: J('활장이 강쇠', ['topknot', '#3a302c', 'bandana', '#3f6a7a', 'hanbokM', '#7a5a44', '#4a3a34', 'beard big', 'bow', 1.08], '활은 당기는 게 아니라 놓는 걸 배우는 거요.', '꽃가면은 눈을 마주치면 사라지니, 등 뒤를 조심하시오.'),
  kingk: J('임금님', ['topknot', '#3a3430', 'kingk', '#22242a', 'hanbokK', '#b8303a', '#9a2830', 'beard', 'scroll', 1.06], '멀리서 온 이여, 꽃비가 그치기 전에 왔구나.', '백성의 배가 부르냐고 물으면 다들 그렇다고 하지. 그래서 밤에 몰래 나가 본다.', '이층 누각에 올라 보아라. 과인도 거기서 바람을 쐰다.'),
  general: J('호위장 무령', ['topknot', '#2b2b30', 'general', '#3a3f4a', 'armor', '#4a5566', '#a8303a', 'stache big', 'sword', 1.12], '검을 뽑는 건 마지막이다. 그 앞에 백 가지가 있지.', '세 번 이어 베면 마지막이 묵직하다. 끊지 마라.'),
  courtlady: J('궁녀 가람', ['bun', '#22222a', 'pin', '#a8404a', 'hanbokF', '#8fb58a', '#3f5f8a', 'cheeks', 'lantern', .95], '쉿, 전하께서 방금 하품하셨어요.', '밤에 등을 다 켜려면 걸음으로 이천 번이에요.'),
  scholar: J('선비', ['topknot', '#2b2b30', 'gat', '#22242a', 'hanbokM', '#e0e4ea', '#c8ccd4', 'stache', 'book', 1.01], '나는 반대하오. 아직 무엇인지는 못 들었지만.', '회의가 길면 꽃잎을 세지요. 오늘은 사백둘.'),
  monk: J('탑지기 무념', ['none', '', '', '', 'robe', '#a8825a', '#8a6a4a', 'beads', 'broom', .98], '한 층 오를 때마다 걱정을 하나 놓고 가시오.', '종은 치지 않아도 울려요. 아주 작게.', '꼭대기 난간에 서면 바람이 대신 대답해 줍니다.'),
  kidk: J('꼬마 솔', ['topknot', '#2b2b30', '', '', 'hanbokM', '#f0c84a', '#5a8aa0', 'cheeks', 'pinwheel', .67], '바람개비는 내가 도는 만큼 돌아!', '학은 쫓아가면 날고, 가만있으면 와. 난 가만있질 못해.'),
  // 네온
  gamer: J('오락실 지우', ['mohawk', '#ff4fa8', 'headphones', '#35e0ff', 'hoodie', '#2f3854', '#22283a', '', 'tablet', .98], '최고 기록? 나야. 2등도 나야.', '너 실제로 점프하잖아. 그거 반칙이야.'),
  ramener: J('라멘집 겐', ['none', '', 'bandana', '#ffffff', 'apron', '#b8433a', '#22283a', 'stache big', 'ladle', 1.05], '국물은 열여덟 시간. 면은 사십 초. 인생도 그래.', '기름 친 면 좋아해? 아, 너한텐 윤활유인가.'),
  student: J('자취생 하루', ['bob', '#6a5a8a', '', '', 'hoodie', '#7a8ac0', '#3a3f58', 'glasses', 'cup', .96], '방은 좁은데 창밖은 넓어. 그럼 된 거지.', '과제 마감이 오늘이야. 그래서 청소를 했어.'),
  dj: J('디제이 비트', ['curly', '#3a2a34', 'headphones', '#ffd24a', 'hoodie', '#ff6f91', '#22283a', 'glasses', '', 1.02], '이 도시는 백이십 비피엠이야. 걸음을 맞춰 봐.', '바늘이 튀는 소리까지 음악이야.'),
  mechanic: J('수리공 모드', ['pony', '#e0803a', 'goggles', '#8a9098', 'shirt', '#e0a040', '#3f4a68', 'cheeks', 'wrench', .99], '어디 아파? 삐걱거리면 말해. 기름은 서비스야.', '너 꽤 오래된 모델이네. 그런데 부품이 다 새거야. 누가 널 아끼나 봐.'),
  hacker: J('해커 널', ['long', '#4dffb0', 'hood', '#1a2136', 'hoodie', '#1f2740', '#14161c', 'glasses', 'tablet', .97], '난 여기 없어. 넌 아무도 못 봤고.', '몬스터 출현 기록을 뽑아 봤는데, 밤에 1.5배야.'),
  gardener: J('옥상 정원사 풀', ['bun', '#5a8a5a', 'straw', '#e8d8a0', 'apron', '#8fd0a0', '#3a5a4a', 'cheeks', 'can', .97], '콘크리트에도 씨는 떨어져. 물만 주면 돼.'),
  barista: J('바리스타 로즈', ['bob', '#ff8ab0', 'visor', '#22283a', 'apron', '#22283a', '#ff4fa8', '', 'cup', .98], '라떼 위에 네 얼굴 그렸어. 동그라미 하나면 되더라.', '새벽 세 시 손님이 제일 좋은 이야기를 해.'),
  concierge: J('안내 로봇 아리', ['robot', '#e0e4ee', '', '', 'robot', '#e0e4ee', '#35e0ff', '', '', 1], '어서 오십시오. 전망대는 오른쪽 승강기입니다. 높이 79미터, 소요 시간 3초.', '동료를 만나 반갑습니다. 삐빅. 이건 농담이었습니다.'),
  robotn: J('청소 로봇 22호', ['robot', '#ffb03a', '', '', 'robot', '#ffb03a', '#4dffb0', '', 'broom', .72], '먼지. 먼지. …당신은 먼지가 아니군요.', '오늘 쓴 거리 41킬로미터. 도시는 여전히 둥급니다.'),
  tourist: J('관광객 벨라', ['long', '#e0b46a', 'sunhat', '#f4e0c0', 'dress', '#ff9a6a', '#ffd25a', 'glasses', 'camera', .99], '찍을게요! 하나, 둘… 아, 뚜껑.', '관람차 세 번 탔어요. 세 번 다 무서웠어요.'),
  streetkid: J('골목 꼬마 핍', ['mohawk', '#4dffb0', '', '', 'hoodie', '#8f6bff', '#22283a', 'cheeks', 'pinwheel', .7], '저 탑 꼭대기에서 활강하면 섬을 두 바퀴 돌아. 해 봐.', '간판 뒤에 숨으면 아무도 못 찾아. 방금 들켰네.'),
  // 옛 마을, 방앗간
  miller: J('방앗간 주인 토마', ['short', '#d8c8a8', 'beret', '#8a7a6a', 'apron', '#e8dcc6', '#6a5a4a', 'stache big', 'sack', 1.06], '바람이 일을 하고 난 잠을 자. 공평하지?', '온몸이 하얀 건 나이가 아니라 밀가루야.'),
  villager: J('마을 사람', ['short', '#6a4a34', '', '', 'shirt', '#7a9a6a', '#5a5a7a', '', '', 1], '이 마을이 제일 먼저 생겼어. 우물이 있거든.', '풍차 안에도 들어가 봐. 톱니가 볼만해.'),
};
// 같은 가게가 여럿이면 다른 사람이 지킨다: 이름과 머리, 옷 빛깔을 바꾼 이웃
const NM = ['', '보리', '도담', '새봄', '이든', '마루'], HR = ['#3a2a26', '#7a4a2a', '#c98a4a', '#2b2b33', '#a8502e', '#8a8a92'], tint = (c, n) => { if (!c || c[0] !== '#' || c.length < 7) return c; const r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16), l = [[r, g, b], [g, r, b], [b, g, r], [r, b, g], [g, b, r], [b, r, g]][n % 6]; return '#' + l.map(x => x.toString(16).padStart(2, '0')).join(''); };
export function alt(job, n) { const k = job + '~' + n; if (!JOBS[k]) { const J = JOBS[job], L = [...J.look], F = { short: 'pony', pony: 'curly', curly: 'short', long: 'bob', bob: 'bun', bun: 'braid', braid: 'long', old: 'short', none: 'short' }; for (let i = 0; i < n % 3 && F[L[0]]; i++) L[0] = F[L[0]]; if (L[0] !== 'robot') L[1] = HR[n % 6]; L[5] = tint(L[5], n); L[6] = tint(L[6], n); if (!/^(crown|kingk)$/.test(L[2])) L[3] = L[3] === '#ffffff' ? L[3] : tint(L[3], n); L[9] = L[9] * (.94 + n * .025); const w = J.name.split(' '); JOBS[k] = { name: (w.length > 1 ? w.slice(0, -1).join(' ') : w[0]) + ' ' + NM[n % 6], look: L, say: [...J.say.slice(n % J.say.length), ...J.say.slice(0, n % J.say.length)] }; } return k; }
export const TOWN = { v: ['fisher', 'florist', 'granny', 'kid1', 'artist', 'sailor', 'mom', 'keeper'], castle: ['guard', 'guard', 'farmer', 'bard', 'knight', 'tailor', 'smith', 'barkeep'], frost: ['hunter', 'sledder', 'kidsnow', 'nun', 'stargazer', 'cheeser', 'grandma'], oasis: ['weaver', 'spicer', 'cameleer', 'kidsand', 'guardo', 'fruiter', 'dancer'], garden: ['scholar', 'kidk', 'courtlady', 'teacher', 'painterk', 'bowyer', 'monk', 'cook'], neon: ['dj', 'streetkid', 'robotn', 'tourist', 'mechanic', 'student', 'gardener', 'gamer'] };
// 안에서 주는 것. 체력을 채워 준다
export const GIFT = { baker: '갓 구운 빵', inn: '따뜻한 수프', mom: '국 한 그릇', fisher: '구운 생선', barkeep: '포도 주스', farmer: '찐 감자', alchemist: '초록 물약', cheeser: '치즈 한 조각', grandma: '군고구마', hunter: '육포', teaman: '박하차', fruiter: '석류', spicer: '생강 사탕', teamaster: '매화차', herbalist: '쌍화탕', cook: '인절미', lady: '약과', ramener: '라멘 한 그릇', barista: '따뜻한 라떼', student: '컵라면', keeper: '멸치 주먹밥', king: '왕실 배추전', queeno: '얼음 화채', kingk: '수정과', monk: '산나물 비빔밥', miller: '밀떡' };
// 날씨와 시간에 따라 한마디 더
export const AIR = { night: ['밤길 조심해. 도시 밖은 몬스터가 더 나와.', '이 시간엔 창문 불빛이 제일 예뻐.', '하암… 나도 곧 들어갈 거야.'], rain: ['비 오네. 처마 밑으로 와.', '비 냄새 좋지 않아?', '우산? 너 녹슬지 않아?'], win: ['네 얘기 들었어. 몬스터를 꽤 혼내 줬다며?', '덕분에 밤길이 조용해졌어. 고마워.'] };
// ── 부탁 ── who: 도시:직업. hunt 몬스터 잡기, pet 길 잃은 동물 데려오기, bring 물건 들고 오기, mail 편지 전하기, room 어느 방에 들어가 보기
export const TASKS = [
  { id: 'f1', who: 'v:florist', t: '화분 도둑', kind: 'hunt', mob: 'jelly', n: 4, near: 'spawn', ask: '젤리뿔이 밤마다 화분을 뿔로 찔러 가. 네 마리만 쫓아 줄래?', done: '골목이 다시 환해졌어! 이 꽃말은 "고마워"야.', coin: 15 },
  { id: 'f2', who: 'v:mom', t: '고양이 나비', kind: 'pet', beast: 'cat', at: ['town', 9, 14], ask: '우리 고양이 나비가 옛 마을 쪽으로 갔어. 쓰다듬으면 따라올 거야. 데려와 줄래?', done: '나비야! 어디 갔었어. 정말 고마워, 국 한 그릇 더!', coin: 20 },
  { id: 'f3', who: 'v:sailor', t: '등대 꼭대기', kind: 'room', room: 'light', top: 1, ask: '등대 안에 들어가 맨 위층까지 올라가 봐. 거기서 보면 길이 보여.', done: '봤지? 전부 이어져 있어. 바다가 길이야.', coin: 15 },
  { id: 'f4', who: 'castle:knight', t: '숲의 그루터기', kind: 'hunt', mob: 'stump', n: 3, near: 'forest', ask: '가을 숲의 그루터기가 사람을 문다는군. 진짜 그루터기는 눈을 안 떠. 셋만 베고 와.', done: '훌륭해. 이제 널 견습 기사로 부르지. 배지는 없어.', coin: 25 },
  { id: 'f5', who: 'castle:farmer', t: '궤짝 하나만', kind: 'bring', item: 'crate', ask: '배추 담을 상자가 모자라. 상자 하나 들고 와 줄래? 꾸러미에도 있을걸.', done: '딱 좋아! 배추가 웃는 것 같지 않아?', coin: 10 },
  { id: 'f6', who: 'castle:bard', t: '눈 나라에 보내는 노래', kind: 'mail', to: 'frost:nun', ask: '이 악보를 서리 대성당의 아그네스에게 전해 줘. 높은 음이 빠졌다고 꼭 말해 주고.', got: '릴로의 악보네! 높은 음이 빠졌다고? 그건 내가 부르면 돼.', done: '받았대? 뭐래? …빠진 음을 불러 준대? 아, 눈물 나.', coin: 25 },
  { id: 'f7', who: 'frost:hunter', t: '서리늑대 무리', kind: 'hunt', mob: 'wolf', n: 4, near: 'snow', ask: '늑대들이 썰매길까지 내려왔어. 네 마리만 산으로 돌려보내 줘. 둘러싸이기 전에 움직여.', done: '살아 왔군. 그럼 친구야. 육포 먹어.', coin: 30 },
  { id: 'f8', who: 'frost:kidsnow', t: '길 잃은 펭귄', kind: 'pet', beast: 'penguin', at: ['snow', 24, 10], ask: '아기 펭귄이 설산 위에 혼자 있어! 무서울 거야. 데려와 줘, 응?', done: '뒤뚱이 왔다! 우리 이제 셋이 미끄럼 탈 거야. 너도!', coin: 20 },
  { id: 'f9', who: 'oasis:cameleer', t: '모래가 움찔', kind: 'hunt', mob: 'scorp', n: 3, near: 'desert', ask: '전갈이 낙타 길에 숨어 있어. 모래가 솟으면 옆으로 피하고, 나온 틈에 쳐. 셋만 부탁해.', done: '낙타들이 줄을 섰어. 너한테 인사하려고.', coin: 30 },
  { id: 'f10', who: 'oasis:dancer', t: '꽃비의 부채', kind: 'mail', to: 'garden:painterk', ask: '꽃비 궁궐의 화공 윤슬에게 이 부채를 전해 줘. 그림이 바래서 새로 그려야 해.', got: '사막의 부채로군요. 모래바람이 그림을 다 마셨네. 새로 그려 두지요.', done: '다시 그려 준대? 다음 춤은 꽃 춤이야.', coin: 25 },
  { id: 'f11', who: 'garden:bowyer', t: '등 뒤의 꽃가면', kind: 'hunt', mob: 'mask', n: 3, near: 'blossom', ask: '꽃가면이 벚꽃 언덕을 홀리고 있소. 사라지면 곧 등 뒤요. 셋을 벗겨 주시오.', done: '꽃이 다시 꽃처럼 지는구려. 고맙소.', coin: 30 },
  { id: 'f12', who: 'garden:monk', t: '아홉 층의 걱정', kind: 'room', room: 'pagoda', top: 1, ask: '탑 안으로 들어가 맨 위층까지 올라가 보시오. 층마다 걱정을 하나씩 놓고.', done: '가벼워졌소? 놓고 온 건 제가 쓸어 두지요.', coin: 15 },
  { id: 'f13', who: 'neon:mechanic', t: '돌덩이가 필요해', kind: 'bring', item: 'rock', ask: '프레스가 헐거워. 눌러 둘 바위 하나만 들고 와 줘. 무거울수록 좋아.', done: '쿵! 이 소리야. 기계가 얌전해졌어.', coin: 15 },
  { id: 'f14', who: 'neon:streetkid', t: '강아지 비트', kind: 'pet', beast: 'dog', at: ['beach', 8, 6], ask: '우리 비트가 배에 숨어 탔다가 해변에 내렸대. 쓰다듬으면 기억할 거야. 데려와 줘!', done: '비트! 짠내 나! 고마워, 비밀 통로 알려 줄게. …다음에.', coin: 20 },
  { id: 'f15', who: 'castle:guard', t: '걸어 다니는 바위', kind: 'hunt', mob: 'golem', n: 1, near: 'ruins', after: ['f4'], ask: '유적의 바위가 일어나 걷는다는 보고다. 바위거인 우르르. 내려찍을 때 점프해서 피하고, 지쳤을 때 쳐라.', done: '…정말 해냈나. 경례! 이건 움직여도 되는 거다.', coin: 60 },
];
