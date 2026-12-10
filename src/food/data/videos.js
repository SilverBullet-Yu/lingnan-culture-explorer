/* 24 道菜的科普介绍视频。
 * 全部为 B 站（国内可直连），逐条经 WebFetch 实页验证可用，统一 autoplay=0；
 * 页面采用「点击封面才挂载 iframe」的懒加载模式，避免自动播放与音频残留。
 * videos 字段：{ platform, videoId, title, url, embed, note }
 */
export const DISH_VIDEOS = {
  // ---------- 潮汕 ----------
  'chaoshan-yufan': [
    { platform: 'bilibili', videoId: 'BV1LfGJ6mEQj', title: '叫饭却不是饭，最朴素的加工方式，却保留了极致的海洋风味。', url: 'https://www.bilibili.com/video/BV1LfGJ6mEQj', embed: 'https://player.bilibili.com/player.html?bvid=BV1LfGJ6mEQj&page=1&high_quality=1&danmaku=0&autoplay=0', note: '烟火中国味·潮汕鱼饭专题' },
    { platform: 'bilibili', videoId: 'BV1Eh4y197F1', title: '潮汕有一种特色美食叫做“鱼饭”，是用小海鱼用海水烹煮后做出来的，因为可以直接当饭吃，所以也叫鱼饭', url: 'https://www.bilibili.com/video/BV1Eh4y197F1', embed: 'https://player.bilibili.com/player.html?bvid=BV1Eh4y197F1&page=1&high_quality=1&danmaku=0&autoplay=0', note: '寻味潮汕·鱼饭专题' },
  ],
  'chaoshan-luzhurou': [
    { platform: 'bilibili', videoId: 'BV12hKv68EQW', title: '潮汕家庭卤水｜VLOG', url: 'https://www.bilibili.com/video/BV12hKv68EQW', embed: 'https://player.bilibili.com/player.html?bvid=BV12hKv68EQW&page=1&high_quality=1&danmaku=0&autoplay=0', note: '潮汕家庭卤水，含卤猪五花（卤猪肉同源）' },
    { platform: 'bilibili', videoId: 'BV1QGaZ6wEwh', title: '在家复刻地道潮汕卤味拼盘，配白粥绝了', url: 'https://www.bilibili.com/video/BV1QGaZ6wEwh', embed: 'https://player.bilibili.com/player.html?bvid=BV1QGaZ6wEwh&page=1&high_quality=1&danmaku=0&autoplay=0', note: '潮汕卤味拼盘，含卤五花肉' },
  ],
  'chaoshan-guotiao': [
    { platform: 'bilibili', videoId: 'BV1nnquBnEHW', title: '潮汕老式粿条，原来是这样做出来的', url: 'https://www.bilibili.com/video/BV1nnquBnEHW', embed: 'https://player.bilibili.com/player.html?bvid=BV1nnquBnEHW&page=1&high_quality=1&danmaku=0&autoplay=0', note: '寻味潮汕·老式粿条做法' },
    { platform: 'bilibili', videoId: 'BV16LaV6HEdy', title: '潮汕牛肉粿条', url: 'https://www.bilibili.com/video/BV16LaV6HEdy', embed: 'https://player.bilibili.com/player.html?bvid=BV16LaV6HEdy&page=1&high_quality=1&danmaku=0&autoplay=0', note: '潮汕牛肉粿条做法' },
  ],
  'chaoshan-yuwan': [
    { platform: 'bilibili', videoId: 'BV1JS4y1C76A', title: '得味一尝三拍掌，闻香十步九回头。潮汕出名的不止牛丸，还有达濠的鱼丸！', url: 'https://www.bilibili.com/video/BV1JS4y1C76A', embed: 'https://player.bilibili.com/player.html?bvid=BV1JS4y1C76A&page=1&high_quality=1&danmaku=0&autoplay=0', note: '《广东印记》官方·达濠鱼丸非遗专题' },
    { platform: 'bilibili', videoId: 'BV1aq1jYQENw', title: '潮汕除了牛肉丸好吃，其实鱼丸也很出名，特别是达濠的鱼丸！', url: 'https://www.bilibili.com/video/BV1aq1jYQENw', embed: 'https://player.bilibili.com/player.html?bvid=BV1aq1jYQENw&page=1&high_quality=1&danmaku=0&autoplay=0', note: '寻味潮汕·达濠鱼丸' },
  ],
  'chaoshan-zaxian': [
    { platform: 'bilibili', videoId: 'BV1MWDNY8EMC', title: '潮汕咸乌橄榄，好吃不腻的味道，吃糜必备杂咸菜', url: 'https://www.bilibili.com/video/BV1MWDNY8EMC', embed: 'https://player.bilibili.com/player.html?bvid=BV1MWDNY8EMC&page=1&high_quality=1&danmaku=0&autoplay=0', note: '潮汕杂咸之乌橄榄，配糜（白粥）经典' },
    { platform: 'bilibili', videoId: 'BV17gtEziEGC', title: '潮汕人为什么对白粥情有独钟', url: 'https://www.bilibili.com/video/BV17gtEziEGC', embed: 'https://player.bilibili.com/player.html?bvid=BV17gtEziEGC&page=1&high_quality=1&danmaku=0&autoplay=0', note: '相关：潮汕白粥与杂咸配菜介绍' },
  ],
  'chaoshan-shaguozhou': [
    { platform: 'bilibili', videoId: 'BV1vsx76gEec', title: '潮汕梭子蟹砂锅粥食谱｜瑶柱、冬菜、花生酱，一锅完成', url: 'https://www.bilibili.com/video/BV1vsx76gEec', embed: 'https://player.bilibili.com/player.html?bvid=BV1vsx76gEec&page=1&high_quality=1&danmaku=0&autoplay=0', note: '潮汕砂锅粥详细食谱' },
    { platform: 'bilibili', videoId: 'BV15Z42117Km', title: '潮汕美食｜砂锅粥', url: 'https://www.bilibili.com/video/BV15Z42117Km', embed: 'https://player.bilibili.com/player.html?bvid=BV15Z42117Km&page=1&high_quality=1&danmaku=0&autoplay=0', note: '潮汕砂锅粥介绍' },
  ],
  'chaoshan-zhaxiabing': [
    { platform: 'bilibili', videoId: 'BV1a5411N7r4', title: '咸香酥脆的炸虾饼和芋丝饼，自己做就放多点虾跟芋丝吧', url: 'https://www.bilibili.com/video/BV1a5411N7r4', embed: 'https://player.bilibili.com/player.html?bvid=BV1a5411N7r4&page=1&high_quality=1&danmaku=0&autoplay=0', note: '潮汕炸虾饼家常做法' },
    { platform: 'bilibili', videoId: 'BV1sE411T7iE', title: '潮汕特色炸虾饼，看着都香，配点小酒太解馋了', url: 'https://www.bilibili.com/video/BV1sE411T7iE', embed: 'https://player.bilibili.com/player.html?bvid=BV1sE411T7iE&page=1&high_quality=1&danmaku=0&autoplay=0', note: '潮汕特色炸虾饼（3.8万播放）' },
  ],
  'chaoshan-yanxia': [
    { platform: 'bilibili', videoId: 'BV1rb411b7pX', title: '挑战潮汕最凶“毒药”，连广东人都不一定敢吃的美味？', url: 'https://www.bilibili.com/video/BV1rb411b7pX', embed: 'https://player.bilibili.com/player.html?bvid=BV1rb411b7pX&page=1&high_quality=1&danmaku=0&autoplay=0', note: '潮汕生腌“毒药”探店 Vlog' },
    { platform: 'bilibili', videoId: 'BV1Pg411X7dc', title: '海鲜届的冰淇淋——潮汕生腌来啦！', url: 'https://www.bilibili.com/video/BV1Pg411X7dc', embed: 'https://player.bilibili.com/player.html?bvid=BV1Pg411X7dc&page=1&high_quality=1&danmaku=0&autoplay=0', note: '潮汕生腌做法教程' },
  ],

  // ---------- 广府 ----------
  'yuefu-changfen': [
    { platform: 'bilibili', videoId: 'BV1xk4y1A7uT', title: '纪录片《“肠”做“肠”有——阿钵与肠粉的故事》', url: 'https://www.bilibili.com/video/BV1xk4y1A7uT', embed: 'https://player.bilibili.com/player.html?bvid=BV1xk4y1A7uT&page=1&high_quality=1&danmaku=0&autoplay=0', note: '广府肠粉人文纪录片' },
    { platform: 'bilibili', videoId: 'BV1cM4y1b7SU', title: '透过镜头看非遗，来广州非遗街区看荔银！', url: 'https://www.bilibili.com/video/BV1cM4y1b7SU', embed: 'https://player.bilibili.com/player.html?bvid=BV1cM4y1b7SU&page=1&high_quality=1&danmaku=0&autoplay=0', note: '相关：荔银肠粉非遗手艺（广式布拉肠粉）' },
  ],
  'yuefu-chashao': [
    { platform: 'bilibili', videoId: 'BV1WK2nYpEA6', title: '蜜汁叉烧饭 | 用平底锅解锁这道经典粤菜！', url: 'https://www.bilibili.com/video/BV1WK2nYpEA6', embed: 'https://player.bilibili.com/player.html?bvid=BV1WK2nYpEA6&page=1&high_quality=1&danmaku=0&autoplay=0', note: '广式蜜汁叉烧做法（14.6万播放）' },
    { platform: 'bilibili', videoId: 'BV18cYv6NEDP', title: '不用烤箱！一口锅在家复刻广式叉烧，软糯入味', url: 'https://www.bilibili.com/video/BV18cYv6NEDP', embed: 'https://player.bilibili.com/player.html?bvid=BV18cYv6NEDP&page=1&high_quality=1&danmaku=0&autoplay=0', note: '广式叉烧家常做法' },
  ],
  'yuefu-baizhuocaixin': [
    { platform: 'bilibili', videoId: 'BV1Fsjn6vEps', title: '精准克数版白灼菜心｜焯水技巧 翠绿脆嫩不发黄', url: 'https://www.bilibili.com/video/BV1Fsjn6vEps', embed: 'https://player.bilibili.com/player.html?bvid=BV1Fsjn6vEps&page=1&high_quality=1&danmaku=0&autoplay=0', note: '白灼菜心焯水技巧教程' },
    { platform: 'bilibili', videoId: 'BV1E8ghz8EZm', title: '探店正宗粤菜 同喜荟 上集 潮汕粤菜 白灼菜心 烧鹅', url: 'https://www.bilibili.com/video/BV1E8ghz8EZm', embed: 'https://player.bilibili.com/player.html?bvid=BV1E8ghz8EZm&page=1&high_quality=1&danmaku=0&autoplay=0', note: '相关：粤菜探店含白灼菜心' },
  ],
  'yuefu-hefen': [
    { platform: 'bilibili', videoId: 'BV1tprwYcEHn', title: '《有功夫 来佛山》第六集：《干炒牛河的秘诀》', url: 'https://www.bilibili.com/video/BV1tprwYcEHn', embed: 'https://player.bilibili.com/player.html?bvid=BV1tprwYcEHn&page=1&high_quality=1&danmaku=0&autoplay=0', note: '佛山文旅官方·干炒牛河（河粉）秘诀' },
    { platform: 'bilibili', videoId: 'BV1n4411x7eh', title: '【香港味道】从白米到干炒牛河【粤语/字幕】', url: 'https://www.bilibili.com/video/BV1n4411x7eh', embed: 'https://player.bilibili.com/player.html?bvid=BV1n4411x7eh&page=1&high_quality=1&danmaku=0&autoplay=0', note: '相关：河粉制作到干炒牛河全流程（粤语中字）' },
  ],
  'yuefu-laohuotang': [
    { platform: 'bilibili', videoId: 'BV1QJKd6bEJ4', title: '老广厨房入夏第一汤，火腿苦瓜排骨汤', url: 'https://www.bilibili.com/video/BV1QJKd6bEJ4', embed: 'https://player.bilibili.com/player.html?bvid=BV1QJKd6bEJ4&page=1&high_quality=1&danmaku=0&autoplay=0', note: '广府老火排骨汤' },
    { platform: 'bilibili', videoId: 'BV1riGi6qEEb', title: '学广东人饮呢碗“正气”节瓜瑶柱煲排骨汤，清甜到由头舒服到落脚', url: 'https://www.bilibili.com/video/BV1riGi6qEEb', embed: 'https://player.bilibili.com/player.html?bvid=BV1riGi6qEEb&page=1&high_quality=1&danmaku=0&autoplay=0', note: '广府老火靓汤·节瓜瑶柱煲排骨汤' },
  ],
  'yuefu-xiajiao': [
    { platform: 'bilibili', videoId: 'BV1V24y1r7XH', title: '广州美食|荣华楼|老广都爱去的百年老字号茶楼|喝早茶 点心 虾饺 凤爪 肠粉', url: 'https://www.bilibili.com/video/BV1V24y1r7XH', embed: 'https://player.bilibili.com/player.html?bvid=BV1V24y1r7XH&page=1&high_quality=1&danmaku=0&autoplay=0', note: '老广早茶探店含虾饺' },
    { platform: 'bilibili', videoId: 'BV1rY411j7kc', title: '水晶虾饺和水晶豆苗饺成品展示，及部分制作过程', url: 'https://www.bilibili.com/video/BV1rY411j7kc', embed: 'https://player.bilibili.com/player.html?bvid=BV1rY411j7kc&page=1&high_quality=1&danmaku=0&autoplay=0', note: '广式水晶虾饺制作过程' },
  ],
  'yuefu-yutoudoufutang': [
    { platform: 'bilibili', videoId: 'BV14d4y1X78E', title: '鱼头豆腐汤怎么做汤汁浓白无腥味？教你正确做法，汤鲜味美又好喝', url: 'https://www.bilibili.com/video/BV14d4y1X78E', embed: 'https://player.bilibili.com/player.html?bvid=BV14d4y1X78E&page=1&high_quality=1&danmaku=0&autoplay=0', note: '广府鱼头豆腐汤浓白做法' },
    { platform: 'bilibili', videoId: 'BV1AT4y1u7Pm', title: '大厨教你鱼头豆腐汤正宗做法，汤汁奶白营养丰富', url: 'https://www.bilibili.com/video/BV1AT4y1u7Pm', embed: 'https://player.bilibili.com/player.html?bvid=BV1AT4y1u7Pm&page=1&high_quality=1&danmaku=0&autoplay=0', note: '大厨教鱼头豆腐汤正宗做法' },
  ],
  'yuefu-xiajiangqiezi': [
    { platform: 'bilibili', videoId: 'BV1ve4y1A7Pa', title: '阿爷厨房 Sr.4 #21 虾酱啫啫生菜、茹香茄子 李家鼎、谭玉瑛 粤语中字 TVB', url: 'https://www.bilibili.com/video/BV1ve4y1A7Pa', embed: 'https://player.bilibili.com/player.html?bvid=BV1ve4y1A7Pa&page=1&high_quality=1&danmaku=0&autoplay=0', note: '相关：TVB《阿爷厨房》广府虾酱与茄子菜式，虾酱茄子同源' },
  ],
  'yuefu-xianxiayuntun': [
    { platform: 'bilibili', videoId: 'BV1ayQjYBEc3', title: '广式云吞汤(粤语) / 海外家庭版 / 汤清，肉馅脆爽弹牙的关键', url: 'https://www.bilibili.com/video/BV1ayQjYBEc3', embed: 'https://player.bilibili.com/player.html?bvid=BV1ayQjYBEc3&page=1&high_quality=1&danmaku=0&autoplay=0', note: '广式鲜虾云吞汤做法（粤语中字）' },
  ],

  // ---------- 客家 ----------
  'hakka-niangdoufu': [
    { platform: 'bilibili', videoId: 'BV1NA411J7jn', title: '象征着福气和吉祥如意的客家酿豆腐', url: 'https://www.bilibili.com/video/BV1NA411J7jn', embed: 'https://player.bilibili.com/player.html?bvid=BV1NA411J7jn&page=1&high_quality=1&danmaku=0&autoplay=0', note: 'CCTV-17《地球村日记》·客家酿豆腐专题' },
    { platform: 'bilibili', videoId: 'BV1JgRwYjELT', title: '客家酿油豆腐', url: 'https://www.bilibili.com/video/BV1JgRwYjELT', embed: 'https://player.bilibili.com/player.html?bvid=BV1JgRwYjELT&page=1&high_quality=1&danmaku=0&autoplay=0', note: '相关：客家酿油豆腐纪录片（酿豆腐同源）' },
  ],
  'hakka-meicai': [
    { platform: 'bilibili', videoId: 'BV1Bx4y127W8', title: '梅菜扣肉怎么做才好吃？', url: 'https://www.bilibili.com/video/BV1Bx4y127W8', embed: 'https://player.bilibili.com/player.html?bvid=BV1Bx4y127W8&page=1&high_quality=1&danmaku=0&autoplay=0', note: '央视纪录官方·梅菜扣肉做法' },
    { platform: 'bilibili', videoId: 'BV1LY41147LJ', title: '95岁客家老奶奶传统梅菜扣肉做法，满满的家乡味道', url: 'https://www.bilibili.com/video/BV1LY41147LJ', embed: 'https://player.bilibili.com/player.html?bvid=BV1LY41147LJ&page=1&high_quality=1&danmaku=0&autoplay=0', note: '客家老奶奶传统梅菜扣肉' },
  ],
  'hakka-ban': [
    { platform: 'bilibili', videoId: 'BV133411J7KW', title: '梅州丰顺碗粄一条街：上100种客家小吃', url: 'https://www.bilibili.com/video/BV133411J7KW', embed: 'https://player.bilibili.com/player.html?bvid=BV133411J7KW&page=1&high_quality=1&danmaku=0&autoplay=0', note: '相关：客家粄类（碗粄/甜粄/发粄/桃粄）探店' },
    { platform: 'bilibili', videoId: 'BV1J6sZ6tEhj', title: '广东河源，我将为五指毛桃鸡和艾粄萝卜粄再来一遍的地方', url: 'https://www.bilibili.com/video/BV1J6sZ6tEhj', embed: 'https://player.bilibili.com/player.html?bvid=BV1J6sZ6tEhj&page=1&high_quality=1&danmaku=0&autoplay=0', note: '相关：河源客家艾粄、萝卜粄' },
  ],
  'hakka-sungan': [
    { platform: 'bilibili', videoId: 'BV1Ughi6cEsc', title: '淘米水泡笋干一昼夜，和五花肉慢炖2小时，比肉还抢手', url: 'https://www.bilibili.com/video/BV1Ughi6cEsc', embed: 'https://player.bilibili.com/player.html?bvid=BV1Ughi6cEsc&page=1&high_quality=1&danmaku=0&autoplay=0', note: '笋干焖肉（笋干与五花肉慢炖）详细做法' },
  ],
  'hakka-niangqiezi': [
    { platform: 'bilibili', videoId: 'BV1gZ4y1o77h', title: '煎酿三宝（茄子，凉瓜，圆椒）粤语 / 酿三宝如何不易散开', url: 'https://www.bilibili.com/video/BV1gZ4y1o77h', embed: 'https://player.bilibili.com/player.html?bvid=BV1gZ4y1o77h&page=1&high_quality=1&danmaku=0&autoplay=0', note: '相关：煎酿三宝含客家酿茄子做法（粤语中字）' },
  ],
  'hakka-doufuban': [
    { platform: 'bilibili', videoId: 'BV11J411275u', title: '慢食客家：百佳豆腐和炸荞粄', url: 'https://www.bilibili.com/video/BV11J411275u', embed: 'https://player.bilibili.com/player.html?bvid=BV11J411275u&page=1&high_quality=1&danmaku=0&autoplay=0', note: '相关：慢食客家官方·客家豆腐与粄食，豆腐粄同属客家粄食' },
  ],
  'hakka-qingcaidoufu': [
    { platform: 'bilibili', videoId: 'BV1SV411R7Ap', title: '小白菜炖豆腐，汤浓味鲜，营养丰富，连喝一碗还想喝', url: 'https://www.bilibili.com/video/BV1SV411R7Ap', embed: 'https://player.bilibili.com/player.html?bvid=BV1SV411R7Ap&page=1&high_quality=1&danmaku=0&autoplay=0', note: '家常青菜豆腐汤（11.7万播放）' },
    { platform: 'bilibili', videoId: 'BV1sz411b7sK', title: '青菜豆腐汤', url: 'https://www.bilibili.com/video/BV1sz411b7sK', embed: 'https://player.bilibili.com/player.html?bvid=BV1sz411b7sK&page=1&high_quality=1&danmaku=0&autoplay=0', note: '青菜豆腐汤简单做法' },
  ],
};
