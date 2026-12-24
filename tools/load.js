// 화면 없이 게임 데이터와 규칙을 불러온다 (Node)
module.exports = () => { if (process.env.OLD) global.NO_BALANCE = 1; if (process.env.LV) global.LV_ = JSON.parse(process.env.LV); for (const f of ['data', 'cast', 'land', 'act2', 'act3', 'act4', 'act5', 'act6', 'balance', 'items', 'core']) require(`../${f}.js`); };
