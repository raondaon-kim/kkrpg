// 화면 없이 게임 데이터와 규칙을 불러온다 (Node)
module.exports = () => { for (const f of ['data', 'cast', 'land', 'act2', 'act3', 'act4', 'act5', 'act6', 'core']) require(`../${f}.js`); };
