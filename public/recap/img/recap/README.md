리캡 사진 폴더

1. 사진을 이 폴더에 넣습니다. 세로(9:16) 사진이 가장 잘 맞고, 가로 1080px·용량 300KB 이하로 줄여 넣는 걸 권장해요.
2. data/recap.json에서 원하는 슬라이드에 "img" 를 추가합니다.
   {"tone":"ink","kicker":"8월 25일 · 코엑스 마곡","big":"중앙해커톤","sub":"...","img":"img/recap/hackathon.jpg"}
3. 사진에서 보여 줄 위치를 바꾸고 싶으면 "pos" 를 넣어요. 예: "pos":"center top", "pos":"30% 50%"
   사진이 있으면 글자는 흰색으로 아래쪽에 깔리고, 위아래로 은은한 어둠이 깔려 글자가 잘 보이게 됩니다.

인스탁스 프레임(대회 장)
- 아래 이름으로 넣으면 해당 장 위쪽 폴라로이드에 자동으로 들어가요. 가로 사진(단체사진)이 잘 맞아요(사진 칸 비율 99:62).
  mt.jpg · ideathon.jpg · unity.jpg · central-hackathon.jpg · sinchonthon.jpg · startup-competition.jpg · chak.jpg
- 파일이 없으면 정식 버전에선 프레임이 숨겨지고, QA 버전에서만 '사진 자리'가 보여요.
