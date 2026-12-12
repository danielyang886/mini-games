export const english = {
  "Mini Games · 小游戏厅": "Mini Games · Arcade",
  小游戏厅: "Arcade",
  今天: "What will you ",
  "玩哪一款？": "play today?",
  "时间循环 · NEW": "Time loop · NEW",
  "留下过去的自己，联手劫走金库核心。":
    "Team up with your past selves to steal the core.",
  "开玩 ↗": "Play ↗",
  "单人 · 好友挑战": "Solo · Challenge a friend",
  "切五刀，挑战完美对半分。": "Five cuts. Can you split each shape 50/50?",
  "人机 · 同屏双人": "Vs CPU · Local duo",
  "同时落子，连成一片抢分。": "Move together. Connect tiles to score.",
  "钓鱼 · 好友挑战": "Fishing · Challenge a friend",
  "浮漂一沉就提竿，五竿比总重量。":
    "Strike when the float dips. Weigh five catches.",
  "好友挑战 · NEW": "Challenge a friend · NEW",
  "同屏双人 · NEW": "Local duo · NEW",
  "翻转十字星阵，让整片夜空亮起来。":
    "Flip stars in a cross to light up the sky.",
  "从两角出发，变色吞并相邻海域。":
    "Race from opposite corners to claim the reef.",
  "记住点心位置，配对成功再翻一次。": "Match two snacks to earn another turn.",
  "看准时机落楼，悬空的部分会掉落。":
    "Stack floors before the overhang falls away.",
  "切换内外轨道，躲开陨石收集星光。":
    "Switch orbits to dodge rocks and catch stars.",
  "09 款可玩": "09 games",
  "← 大厅": "← Arcade",
  "← 小游戏厅": "← Arcade",
  "← 游戏大厅": "← Arcade",
  "回声劫案 / ECHO HEIST": "Echo Heist · Mini Games",
  回声劫案: "Echo Heist",
  "声音 · 开": "Sound · On",
  "金库俯视图，左侧为撤离点，右侧为核心":
    "Vault map. Exit on the left, core on the right.",
  左摇杆移动: "Stick to move",
  相位冲刺: "Dash",
  "WASD / 方向键 移动 空格 冲过红线 E 留影 R 重试 Esc 暂停":
    "WASD / Arrows Move · Space Dash through beams · E Record · R Retry · Esc Pause",
  重试本轮: "Retry loop",
  撤回留影: "Undo echo",
  暂停: "Pause",
  分享同局: "Share",
  重玩本局: "Replay",
  "换一局 ↗": "New game ↗",
  模式: "Mode",
  单人: "Solo",
  同屏双人: "Local duo",
  人机: "Vs CPU",
  "点击画面或按空格切换轨道。避开红色陨石，每过一道得 1 分，接住金星再加 2 分。":
    "Tap or press Space to switch orbits. Dodge red rocks for 1 point each and catch gold stars for 2 more.",
  "每次翻两张，相同得一分并继续。双人模式下，翻错就换人。":
    "Flip two cards. Match a pair for a point and another turn. In duo mode, a miss passes the turn.",
  "一号从左上、二号从右下出发。选新颜色吞并相连的同色格，双方当前颜色禁选。先占 33 格获胜。":
    "P1 starts at the top left, P2 at the bottom right. Pick a color to claim connected tiles of that color. Neither current color is allowed. First to 33 wins.",
  "点击画面或按空格放下楼层。偏差很小会自动对齐，连续三次完美可加宽楼层。":
    "Tap or press Space to drop a floor. Close drops snap into place. Three perfect drops widen the tower.",
  "每次点击会翻转中心和上下左右的星星。用尽量少的步数点亮全部 25 颗。":
    "Flip a star and its four neighbors. Light all 25 in as few moves as possible.",
  "换一局 ↻": "New game ↻",
  "浮漂下沉时提竿，五竿比总重量":
    "Strike when the float dips. Compare total weight over five casts.",
  "每竿渔获（克）": "Catch per cast in grams",
  点击按钮或按空格键: "Tap the button or press Space",
  复制好友挑战链接: "Copy challenge link",
  玩法说明: "How to play",
  格子: "Grid ",
  对决: "Duel",
  人机练习: "Vs CPU",
  好友房间: "Room",
  "邀请链接，选中复制": "Select to copy invite link",
  棋盘: "Board",
  锁定落子: "Lock in",
  "横竖每连一边 +1 分 · 撞格变成 ✕": "+1 per shared edge · Collisions become ✕",
  八轮抢分: "Eight rounds",
  "每轮各选一个空格，锁定后同时揭晓。选中同一格会留下障碍。己方每对上下或左右相邻的棋子得 1 分，斜角不计。八轮后分高者胜。":
    "Pick an empty cell. Both moves are revealed together. A collision blocks the cell. Each horizontal or vertical pair of your tiles earns one point. Highest score after eight rounds wins.",
  "点选后可修改，也可用方向键移动焦点、空格选格，再用 Tab 切到锁定按钮。电脑在每轮开始时选好位置。同屏时请另一位玩家先移开视线，交接后再选格。切换模式会开始新局。":
    "Change your pick before locking in. Use arrows to move, Space to select and Tab to reach Lock in. The CPU picks at the start of the round. On a shared device, look away until your turn. Changing modes starts a new game.",
  知道了: "Got it",
};
for (const [zh, en] of Object.entries({
  格子对决: "Grid Duel",
  浮漂小钓: "Float Fishing",
  彗星换轨: "Comet Switch",
  点亮星图: "Star Map",
  野餐翻翻乐: "Picnic Pairs",
  珊瑚争海: "Reef Race",
  云端叠楼: "Cloud Tower",
})) {
  english[zh] = en;
  english[zh + " · Mini Games"] = en + " · Mini Games";
}
