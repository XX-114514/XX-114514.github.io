/*
 * Rogue Cell — a small evasion roguelike built for the portfolio.
 * You play a cancer cell trying to survive contact with the immune system.
 * Self-contained: no dependencies, canvas 2D only.
 */
(() => {
  const root = document.querySelector("[data-cell-game]");
  if (!(root instanceof HTMLElement)) return;
  const canvas = root.querySelector("[data-game-canvas]");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  let ctx = canvas.getContext("2d", { alpha: false }); // reassigned briefly while codex portraits are drawn
  if (!ctx) return;

  const isZh = document.documentElement.lang.toLowerCase().startsWith("zh");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouchDevice = window.matchMedia("(pointer: coarse)").matches;

  /* ---------------------------------------------------------------- */
  /* Strings                                                           */
  /* ---------------------------------------------------------------- */
  const STR = isZh ? {
    ready: "准备就绪",
    running: "存活中",
    paused: "已暂停",
    over: "已被清除",
    startTitle: "Rogue Cell",
    startSub: "扮演一个癌细胞，躲避免疫系统的追杀，能活多久？",
    ctlMove: "移动", ctlAbility: "释放能力", ctlPause: "暂停", ctlStats: "属性",
    ctlTouchMove: "左下摇杆移动", ctlTouchAbility: "右下按钮释放能力",
    skipKey: "按 Enter 跳过", skipTouch: "轻触跳过",
    closeBtn: "关闭", changeModeBtn: "更换模式",
    modeTags: { survival: "15 分钟 · 三幕", story: "15 分钟 · 叙事", rush: "3 分钟 · 单场景" },
    kinds: { passive: "被动", active: "主动能力", boost: "能力强化" },
    buildTitle: "本局突变", fxEvade: "免疫", fxShield: "护盾抵挡",
    startBtn: "开始逃亡",
    resumeBtn: "继续",
    pauseBtn: "暂停",
    restartBtn: "重新开始",
    fullscreenBtn: "全屏",
    moreBtn: "更多",
    codexBtn: "图鉴",
    settingsBtn: "设置",
    rotateHint: "横屏体验更佳",
    dismissBtn: "关闭",
    joystickLabel: "移动摇杆",
    modeSelectLabel: "选择模式",
    modeNames: { survival: "生存模式", story: "剧情模式", rush: "闯关模式" },
    modeDescs: {
      survival: "完整的十五分钟三幕流程——肺、肝、脑依次转移，经典的核心玩法。",
      story: "同样的生存流程，但每次转移都会有更完整的叙事文本，讲述这场病程的推进。",
      rush: "只在肺部单一场景内进行，撑满 3 分钟即算过关——一次快节奏的技巧挑战。"
    },
    settingsTitle: "设置",
    settingsKeysTitle: "按键",
    settingsHint: "点击按钮，然后按下想要绑定的按键",
    pressKeyLabel: "按下按键…",
    resetKeysBtn: "恢复默认",
    keyReserved: "该按键已被占用或保留",
    settingsAudioTitle: "音频",
    musicVolLabel: "音乐音量",
    sfxVolLabel: "音效音量",
    muteLabel: "静音",
    settingsVisualTitle: "画面",
    shakeLabel: "屏幕震动",
    particleLabel: "粒子密度",
    particleLevels: { low: "低", normal: "中", high: "高" },
    codexTitle: "免疫图鉴",
    codexEnemiesTitle: "认识你的对手",
    codexMechanicsTitle: "你的适应性武器库",
    statsBtn: "属性面板",
    statsTitle: "当前属性",
    statsEmpty: "还没有获得任何强化。",
    statLabels: {
      speed: "移动速度", hp: "最大膜完整性", regen: "膜完整性恢复", resist: "接触伤害抗性",
      evasion: "完全免疫几率", xpgain: "增殖倍率", magnet: "营养吸收半径", stealth: "探测范围降低",
      chemoResist: "化疗耐药性", shield: "护盾层数"
    },
    statsAbilitiesTitle: "已解锁能力",
    statsNoAbilities: "尚未解锁任何主动能力。",
    pausedTitle: "已暂停",
    pausedSub: "免疫系统仍在待命。",
    levelupTitle: "细胞发生突变",
    levelupSub: "选择一项适应性变化",
    levelupKeys: "选择一项适应性变化，可按 1 / 2 / 3",
    overTitle: "被免疫系统清除",
    overSub: "这一次，监视系统赢了。",
    timeUpTitle: "肿瘤负荷不可逆转",
    timeUpSub: "十五分钟后，病程还是占了上风——但你撑到了最后。",
    rushClearTitle: "闯关成功",
    rushClearSub: "撑满了 3 分钟——这个器官暂时守住了。",
    rushFailSub: "还没撑到 3 分钟，这次闯关失败了。",
    statTime: "存活时间",
    statLevel: "突变等级",
    statNutrients: "吸收的营养",
    statBest: "历史最佳",
    newBest: "新纪录！",
    hp: "膜完整性",
    xp: "增殖进度",
    level: "Lv",
    abilityNames: { pulse: "细胞因子脉冲", mitosis: "有丝分裂诱饵", hijack: "免疫劫持" },
    organNames: { 1: "肺", 2: "肝", 3: "脑" },
    bootLines: ["正在绕过 MHC-I 呈递…", "下调死亡受体信号…", "重排细胞骨架…", "突变体已就绪"],
    transitionLines: {
      2: ["脱落进入血流…", "在血管中存活…", "在新器官定植…", "转移灶：肝脏"],
      3: ["穿越血脑屏障…", "在中枢神经系统存活…", "在新器官定植…", "转移灶：脑"]
    },
    storyBootLines: ["一个细胞脱离了原发灶的秩序…", "它不再听从凋亡的指令…", "免疫系统尚未察觉…", "潜伏，即将开始"],
    storyTransitionLines: {
      2: ["原发灶已容不下它的野心…", "循环肿瘤细胞挤进血管，随血流漂泊…", "在肝脏的血窦中安顿下来…", "第二幕：肝脏定植"],
      3: ["血脑屏障曾被认为坚不可摧…", "但总有分子能找到缝隙…", "中枢神经系统里，监视更松、增援更慢…", "第三幕：脑转移"]
    },
    milestones: [
      { t: 15, text: "微转移灶已建立" },
      { t: 38, text: "免疫逃逸初见成效" },
      { t: 65, text: "血管新生信号增强" },
      { t: 100, text: "免疫编辑压力达到峰值" },
      { t: 210, text: "适应新的微环境" },
      { t: 310, text: "耐药亚克隆开始出现" },
      { t: 425, text: "肿瘤异质性加剧" },
      { t: 540, text: "免疫抑制微环境成型" },
      { t: 700, text: "治疗耐受性接近极限" },
      { t: 825, text: "宿主储备已近枯竭" }
    ],
    stormWarn: "细胞因子风暴来袭",
    beaconWarn: "树突状细胞信号灯激活",
    cloneWarn: "克隆增殖预警",
    metastasisWarn: "检测到远端转移",
    targetedWarn: "靶向药物锁定",
    cafWarn: "癌症相关成纤维细胞聚集",
    netWarn: "中性粒细胞陷阱形成",
    upgrades: {
      speed: { name: "细胞骨架重塑", desc: "移动速度 +10%" },
      hp: { name: "膜增厚", desc: "最大膜完整性 +20，并完全恢复" },
      stealth: { name: "MHC-I 下调", desc: "免疫细胞的探测范围 -12%" },
      regen: { name: "DNA 错配修复", desc: "每秒回复 1.5 点膜完整性" },
      resist: { name: "粘附抵抗", desc: "受到的接触伤害 -15%" },
      xpgain: { name: "快速分裂", desc: "营养获取的增殖值 +25%" },
      magnet: { name: "趋化性增强", desc: "营养吸收半径 +40%" },
      evasion: { name: "PD-L1 上调", desc: "有几率完全免疫一次接触伤害（+10%，上限 40%）" },
      chemoResist: { name: "耐药性", desc: "降低你对化疗脉冲伤害的敏感度（-20%，上限 80%；对其他伤害无效）" },
      ability_pulse: { name: "细胞因子脉冲", desc: "解锁主动能力：击退并短暂麻痹附近的免疫细胞" },
      ability_mitosis: { name: "有丝分裂诱饵", desc: "解锁主动能力：分裂出一个能自主移动的诱饵细胞，长期吸引免疫细胞的注意" },
      ability_hijack: { name: "免疫劫持", desc: "解锁主动能力：策反一个附近的 T 细胞，使其转而攻击其他免疫细胞（信号灯在范围内时会被优先摧毁）" },
      pulseUp: { name: "脉冲强化", desc: "细胞因子脉冲：冷却 -20%，范围增大" },
      mitosisUp: { name: "增殖强化", desc: "有丝分裂诱饵：冷却 -15%，持续时间更长，且额外多分裂一个诱饵" },
      hijackUp: { name: "劫持强化", desc: "免疫劫持：冷却 -20%，范围增大，策反持续时间更长，且可以一次策反更多 T 细胞" },
      shield: { name: "双核化", desc: "获得一层可抵挡下一次伤害的护盾，会自动恢复" }
    },
    codex: {
      enemies: [
        { dot: "#f1efe7", kicker: "持续追踪 · 一次性", title: "细胞毒性 T 细胞", desc: "一旦发现你就会持续追踪；命中你的瞬间会立即完成脱颗粒并自我凋亡消失——是一次性的威胁——但那次命中仍有几率召来一个克隆增援。长期未能命中也会自行耗竭消失。" },
        { dot: "#ff6b57", kicker: "伏击冲刺", title: "NK 细胞", desc: "平时在远处游荡巡逻，靠近后会先有一次闪烁预警，随后高速冲刺。躲避时向侧面移动比直线逃跑更有效。" },
        { dot: "#f1efe7", kicker: "缓慢吞噬 · 会招募", title: "巨噬细胞", desc: "体型大、移动慢，很容易甩开——但一次完整的吞噬重击会触发抗原呈递，激活附近的 T 细胞，或就地召唤一个新的 T 细胞。" },
        { dot: "#ff6b57", kicker: "范围爆发 · 概率杀伤", title: "化疗脉冲", desc: "杀伤永远是概率性的、从不是必死——命中即死的几率会从存活初期的一成左右，随着时间推移平稳爬升到八成左右，但从未变成必然。即便是最早出现的区域，面积也至少能覆盖战场的四分之一，之后还会继续扩大。免疫细胞、你分裂出的诱饵，乃至被你策反的盟友，都会被同样对待——把追兵引进警戒区始终是一种合理战术。你自己受到的伤害同样会随时间加重。" },
        { dot: "#eac47a", kicker: "增益 · 后期机制", title: "信号灯", desc: "缓慢漂移的树突状细胞式信号灯，会周期性地增强周围所有免疫细胞的速度与探测范围。可以用“免疫劫持”能力直接摧毁它。" },
        { dot: "#c48ce0", kicker: "精准 · 罕见", title: "靶向药物打击", desc: "存活几分钟后开始出现的稀有远程攻击：准星会先持续锁定你的位置，短暂停留后发动一次重击。这次打击是强制生效的——会直接无视护盾和免疫检查点带来的免疫几率。在没有耐药手段的情况下，一次打击至少会扣除当前最大膜完整性的 3/7。打击范围经过精确计算：以基础速度绝无可能在停留窗口内逃出，但恰好 +20% 的速度加成就能让你勉强逃脱。" },
        { dot: "#d89ea8", kicker: "友方 · 基质细胞", title: "癌症相关成纤维细胞", desc: "从肝脏阶段开始出现的基质盟友。躲进它的光环范围内可以获得额外的恢复速度与伤害抗性——真实的肿瘤也会招募这类细胞来获得类似的保护。" },
        { dot: "#f1efe7", kicker: "友方 · 掩护", title: "中性粒细胞陷阱", desc: "脑转移阶段出现的大范围网状区域。免疫细胞进入其中会被明显拖慢，你自己也会变慢，但幅度小得多；同时还能获得隐匿效果与一次性的躲避几率提升——这参考了一个真实（且颇具争议）的现象：本用于捕获病原体的 NET 结构，有时反而会掩护循环肿瘤细胞。" }
      ],
      mechanics: [
        { dot: "#95e5c1", kicker: "主动 [K] · 调虎离山", title: "有丝分裂诱饵", desc: "分裂出的诱饵细胞会持续自主移动、长期存在，把免疫细胞的注意力从你身上分散开；能力升级后可以一次分裂出更多诱饵，而任何杀死诱饵的免疫细胞也会同归于尽。到了脑转移阶段，即使没有这项能力，癌细胞也会开始自主分裂。" },
        { dot: "#95e5c1", kicker: "主动 [L] · 策反", title: "免疫劫持", desc: "策反附近的一个 T 细胞——如果范围内有信号灯，则会优先直接摧毁它。被策反的细胞会主动攻击其他免疫细胞，直至效果结束——这是唯一能反过来清场、而非单纯躲避的手段。能力升级后可以一次策反多个 T 细胞。" },
        { dot: "#eac47a", kicker: "被动 · 免疫检查点", title: "PD-L1 上调", desc: "参考真实的免疫检查点机制：每叠加一层，就提升一次完全免疫接触伤害的几率，上限 40%。" },
        { dot: "#ff6b57", kicker: "被动 · 专对化疗", title: "耐药性", desc: "一项可选的强化，专门削弱化疗脉冲对你造成的伤害——每叠加一层效果更强，最高可达 80%，但对其他任何伤害来源都没有影响。" },
        { dot: "#95e5c1", kicker: "build · 互不冲突", title: "三种能力可以同时拥有", desc: "细胞因子脉冲 [J]、有丝分裂诱饵 [K]、免疫劫持 [L] 并不互斥——可以在同一局中全部解锁，并分别独立升级、独立冷却；按键也可以在工具栏的“设置”中自由更改。" },
        { dot: "#f1efe7", kicker: "涌现 · 后期机制", title: "耗竭与克隆增殖", desc: "长期交战的 T 细胞会自行耗竭消失，但一次命中仍可能触发克隆增殖；存活超过两分钟后，还会周期性出现细胞因子风暴，让所有免疫细胞同时增强。" },
        { dot: "#bf6e3a", kicker: "三幕 · 每幕五分钟", title: "转移：肺 → 肝 → 脑", desc: "每五分钟，癌细胞就会脱落进入血流，并在一个新的器官定植——肺、肝、脑依次切换，各自有不同的色调与重新洗牌的威胁组合。这些节点只改变场景本身：难度、化疗杀伤力和你的基础恢复速度，都会随着总游戏时长连续变化，而不是在切换器官时跳变。" },
        { dot: "#f1efe7", kicker: "总时长 · 十五分钟", title: "时间本身也是对手", desc: "一局游戏不会无限进行下去——无论膜完整性如何，病程都会在十五分钟时追上你。游戏过程中还会随机出现价值更高的大型营养物质，一次能顶好几个普通营养。" },
        { dot: "#95e5c1", kicker: "工具栏 · 属性面板", title: "实时追踪你的build", desc: "工具栏中的“属性面板”会列出你实际强化过的每一项属性——移动速度、抗性、免疫几率、恢复速度等等——以及每个已解锁能力的等级、冷却时间和绑定按键，并随游戏进程实时更新。" },
        { dot: "#ff6b57", kicker: "涌现 · 威胁转移", title: "威胁的重心会转移", desc: "免疫细胞的接触伤害在早期更高、后期会明显减弱；与此同时，化疗与靶向药物的威胁则完全相反——早期温和，后期才是主要的杀伤来源。整局游戏的危险感会从“被追杀”逐渐过渡到“被环境针对”。" },
        { dot: "#c48ce0", kicker: "细胞因子风暴 · 陷阱", title: "风暴中的分子陷阱", desc: "细胞因子风暴发生时，一批小型细胞因子分子会散布在战场上、缓慢漂移，触碰会造成伤害，为风暴增添一层需要主动躲避的挑战。风暴期间吸收营养的收益也会提升——愿意冒险穿过陷阱区觅食，是值得的。" }
      ]
    }
  } : {
    ready: "Ready",
    running: "Surviving",
    paused: "Paused",
    over: "Eliminated",
    startTitle: "Rogue Cell",
    startSub: "You are a cancer cell. Evade the immune system for as long as you can.",
    ctlMove: "Move", ctlAbility: "Abilities", ctlPause: "Pause", ctlStats: "Stats",
    ctlTouchMove: "Joystick, bottom left, to move", ctlTouchAbility: "Buttons, bottom right, for abilities",
    skipKey: "Press Enter to skip", skipTouch: "Tap to skip",
    closeBtn: "Close", changeModeBtn: "Change mode",
    modeTags: { survival: "15 min · three acts", story: "15 min · narrative", rush: "3 min · one organ" },
    kinds: { passive: "Passive", active: "Active ability", boost: "Ability upgrade" },
    buildTitle: "Mutations this run", fxEvade: "Evaded", fxShield: "Blocked",
    startBtn: "Start the run",
    resumeBtn: "Resume",
    pauseBtn: "Pause",
    restartBtn: "Restart",
    fullscreenBtn: "Full screen",
    moreBtn: "More",
    codexBtn: "Codex",
    settingsBtn: "Settings",
    rotateHint: "Rotate for a better view",
    dismissBtn: "Dismiss",
    joystickLabel: "Movement joystick",
    modeSelectLabel: "Choose a mode",
    modeNames: { survival: "Survival", story: "Story", rush: "Rush" },
    modeDescs: {
      survival: "The full fifteen-minute, three-act run — lung, liver, brain — the core experience.",
      story: "The same survival run, but each metastasis now carries fuller narrative text about the disease's progression.",
      rush: "Stays in the lung the whole time — survive 3 minutes to clear it. A short, focused skill test."
    },
    settingsTitle: "Settings",
    settingsKeysTitle: "Keys",
    settingsHint: "Click a button, then press the key you want to bind",
    pressKeyLabel: "Press a key…",
    resetKeysBtn: "Reset to default",
    keyReserved: "That key is reserved or already in use",
    settingsAudioTitle: "Audio",
    musicVolLabel: "Music volume",
    sfxVolLabel: "SFX volume",
    muteLabel: "Mute",
    settingsVisualTitle: "Visuals",
    shakeLabel: "Screen shake",
    particleLabel: "Particle density",
    particleLevels: { low: "Low", normal: "Normal", high: "High" },
    codexTitle: "Field codex",
    codexEnemiesTitle: "Know your opposition",
    codexMechanicsTitle: "Your adaptive arsenal",
    statsBtn: "Stats",
    statsTitle: "Current attributes",
    statsEmpty: "No adaptations acquired yet.",
    statLabels: {
      speed: "Move speed", hp: "Max membrane integrity", regen: "Membrane regeneration", resist: "Contact damage resistance",
      evasion: "Full-evade chance", xpgain: "Proliferation multiplier", magnet: "Nutrient pickup radius", stealth: "Detection radius reduction",
      chemoResist: "Chemoresistance", shield: "Shield charges"
    },
    statsAbilitiesTitle: "Unlocked abilities",
    statsNoAbilities: "No active abilities unlocked yet.",
    pausedTitle: "Paused",
    pausedSub: "Immune surveillance is still standing by.",
    levelupTitle: "Mutation acquired",
    levelupSub: "Choose one adaptation",
    levelupKeys: "Choose one adaptation — press 1, 2 or 3",
    overTitle: "Cleared by the immune system",
    overSub: "Surveillance wins this round.",
    timeUpTitle: "Tumor burden becomes irreversible",
    timeUpSub: "After fifteen minutes, disease progression finally caught up — but you outlasted the clock.",
    rushClearTitle: "Stage cleared",
    rushClearSub: "You held the full 3 minutes — this organ is secure for now.",
    rushFailSub: "Cleared out before the 3-minute mark — the stage failed.",
    statTime: "Time survived",
    statLevel: "Mutation level",
    statNutrients: "Nutrients absorbed",
    statBest: "Best run",
    newBest: "New best!",
    hp: "Membrane integrity",
    xp: "Proliferation",
    level: "Lv",
    abilityNames: { pulse: "Cytokine Pulse", mitosis: "Mitosis Decoy", hijack: "Immune Hijack" },
    organNames: { 1: "Lung", 2: "Liver", 3: "Brain" },
    bootLines: ["Bypassing MHC-I presentation…", "Downregulating death receptors…", "Remodeling cytoskeleton…", "Mutant clone ready"],
    transitionLines: {
      2: ["Shedding into the bloodstream…", "Surviving vascular transit…", "Colonizing a new organ…", "Metastasis site: liver"],
      3: ["Crossing the blood-brain barrier…", "Surviving in the CNS…", "Colonizing a new organ…", "Metastasis site: brain"]
    },
    storyBootLines: ["One cell has slipped the discipline of the primary tumor…", "It no longer answers to apoptosis…", "Surveillance hasn't noticed yet…", "Dormant, and about to begin"],
    storyTransitionLines: {
      2: ["The primary site can no longer hold its ambition…", "A circulating tumor cell rides the bloodstream…", "It settles into the liver's sinusoids…", "Act two: liver colonization"],
      3: ["The blood-brain barrier was once thought impassable…", "But there's always a molecule that finds the gap…", "Surveillance is thinner here, reinforcements slower…", "Act three: brain metastasis"]
    },
    milestones: [
      { t: 15, text: "Micrometastasis established" },
      { t: 38, text: "Early immune evasion" },
      { t: 65, text: "Angiogenic signaling rising" },
      { t: 100, text: "Immunoediting pressure peaks" },
      { t: 210, text: "Adapting to the new microenvironment" },
      { t: 310, text: "Resistant subclones emerging" },
      { t: 425, text: "Tumor heterogeneity increasing" },
      { t: 540, text: "Immunosuppressive niche established" },
      { t: 700, text: "Treatment tolerance nearing its limit" },
      { t: 825, text: "Host reserves nearly exhausted" }
    ],
    stormWarn: "Cytokine storm incoming",
    beaconWarn: "Dendritic signal beacon active",
    cloneWarn: "Clonal expansion incoming",
    metastasisWarn: "Distant metastasis detected",
    targetedWarn: "Targeted therapy lock-on",
    cafWarn: "Cancer-associated fibroblasts gathering",
    netWarn: "Neutrophil extracellular trap forming",
    upgrades: {
      speed: { name: "Cytoskeletal Remodeling", desc: "+10% move speed" },
      hp: { name: "Membrane Thickening", desc: "+20 max membrane integrity, full heal" },
      stealth: { name: "MHC-I Downregulation", desc: "-12% immune cell detection radius" },
      regen: { name: "Mismatch Repair", desc: "Regenerate 1.5 integrity per second" },
      resist: { name: "Adhesion Resistance", desc: "-15% contact damage taken" },
      xpgain: { name: "Rapid Division", desc: "+25% proliferation from nutrients" },
      magnet: { name: "Chemotaxis Boost", desc: "+40% nutrient pickup radius" },
      evasion: { name: "PD-L1 Upregulation", desc: "Chance to fully evade a contact hit (+10%, capped at 40%)" },
      chemoResist: { name: "Chemoresistance", desc: "Reduces your sensitivity to chemo pulse damage specifically (-20%, capped at 80%; no effect on other damage)" },
      ability_pulse: { name: "Cytokine Pulse", desc: "Unlock an active ability: knock back and briefly stun nearby immune cells" },
      ability_mitosis: { name: "Mitosis Decoy", desc: "Unlock an active ability: split off a decoy that moves on its own and keeps drawing attention for a long time" },
      ability_hijack: { name: "Immune Hijack", desc: "Unlock an active ability: turn a nearby T cell so it attacks other immune cells instead of you (a signal beacon in range is destroyed first)" },
      pulseUp: { name: "Pulse Overcharge", desc: "Cytokine Pulse: -20% cooldown, larger radius" },
      mitosisUp: { name: "Mitotic Overcharge", desc: "Mitosis Decoy: -15% cooldown, longer duration, and splits one extra decoy" },
      hijackUp: { name: "Hijack Overcharge", desc: "Immune Hijack: -20% cooldown, larger radius, longer turned duration, and turns more T cells at once" },
      shield: { name: "Binucleation", desc: "Gain a shield that blocks the next hit, then slowly recharges" }
    },
    codex: {
      enemies: [
        { dot: "#f1efe7", kicker: "Chases · one-shot", title: "Cytotoxic T cell", desc: "Tracks you continuously. The instant it lands a hit it finishes degranulating and self-destructs — a one-time threat — though that hit can still call in a clone. Left disengaged too long, it exhausts and clears out on its own." },
        { dot: "#ff6b57", kicker: "Ambushes", title: "NK cell", desc: "Patrols idly at range, then telegraphs a flash before bursting into a fast dash toward you. Dodge sideways rather than running straight away." },
        { dot: "#f1efe7", kicker: "Engulfs · recruits", title: "Macrophage", desc: "Large, slow, and easy to outrun — but a full engulfment hit triggers antigen presentation, which activates nearby T cells or summons a fresh one on the spot." },
        { dot: "#ff6b57", kicker: "Detonates · probabilistic", title: "Chemo pulse", desc: "Every kill is always a roll of the dice, never a certainty — the odds climb steadily from around 10% early to around 80% late, but they never hit 100%. Even the very first zone covers at least a quarter of the arena, and it only grows from there. Immune cells, your own decoys, and even turned allies are all treated the same way if caught inside — luring pursuers in is a legitimate tactic throughout. The hit you personally take also grows heavier as the run goes on." },
        { dot: "#eac47a", kicker: "Buffs · late game", title: "Signal beacon", desc: "A drifting dendritic-style beacon that periodically boosts the speed and detection of every immune cell nearby. Destroy it outright with Immune Hijack." },
        { dot: "#c48ce0", kicker: "Precise · rare", title: "Targeted therapy strike", desc: "A rare, long-interval attack that starts a couple of minutes in: a reticle tracks your position, then locks briefly before firing. The hit is forced — it ignores shields and checkpoint evasion outright. Without some form of resistance, a single strike always costs at least 3/7 of your current max HP. The blast radius is tuned so a cell at base speed can never outrun the lock window, but exactly a +20% speed bonus makes escape just barely possible." },
        { dot: "#d89ea8", kicker: "Friendly · stromal", title: "Cancer-associated fibroblast", desc: "A stromal ally that appears from the liver stage onward. Shelter inside its aura for bonus regeneration and damage resistance — real tumors recruit these cells for exactly this kind of protection." },
        { dot: "#f1efe7", kicker: "Friendly · cover", title: "Neutrophil extracellular trap", desc: "A wide webbed zone that appears in the brain stage. It bogs immune cells down hard — you slow down too, but far less — on top of granting stealth and a burst of evasion. A real (if double-edged) phenomenon where NETs meant to catch pathogens end up shielding circulating tumor cells instead." }
      ],
      mechanics: [
        { dot: "#95e5c1", kicker: "Active [K] · distraction", title: "Mitosis Decoy", desc: "Split off a decoy that moves under its own steam and sticks around, splitting immune cells' attention away from you for a long stretch. Higher tiers split off more than one at once — and any immune cell that finishes one off dies with it. In the brain stage the cell starts dividing on its own, decoy ability or not." },
        { dot: "#95e5c1", kicker: "Active [L] · turncoat", title: "Immune Hijack", desc: "Turn a nearby T cell — or destroy a signal beacon outright if one's in range. A turned cell actively attacks other immune cells until the effect wears off: the one way to fight back instead of just outrunning everything. Higher tiers turn several T cells in a single activation." },
        { dot: "#eac47a", kicker: "Passive · checkpoint", title: "PD-L1 Upregulation", desc: "Modeled on real immune checkpoint biology — each stack raises your chance to fully evade a contact hit, capped at 40%." },
        { dot: "#ff6b57", kicker: "Passive · chemo-specific", title: "Chemoresistance", desc: "An optional pick that specifically dulls chemo pulse damage — each stack cuts it further, up to 80% — without touching resistance to any other source of damage." },
        { dot: "#95e5c1", kicker: "Build · no exclusivity", title: "All three abilities at once", desc: "Cytokine Pulse [J], Mitosis Decoy [K], and Immune Hijack [L] don't compete for the same slot — unlock and upgrade all three in a single run, each on its own cooldown, with remappable keys in the toolbar's Settings menu." },
        { dot: "#f1efe7", kicker: "Emergent · late game", title: "Exhaustion & clonal expansion", desc: "T cells that stay engaged too long fade out on their own, but landing a hit can still trigger clonal expansion — and past the two-minute mark, periodic cytokine storms buff every immune cell at once." },
        { dot: "#bf6e3a", kicker: "Three acts · five minutes each", title: "Metastasis: lung → liver → brain", desc: "Every five minutes the cell sheds into the bloodstream and colonizes a new organ — lung, then liver, then brain — each with its own visual tint and reshuffled threats. Only the scenery changes at these boundaries: difficulty, chemo lethality, and your baseline regeneration all scale continuously with total run time instead." },
        { dot: "#f1efe7", kicker: "Run length · fifteen minutes", title: "The clock is part of the fight", desc: "A run can't go on forever — disease progression catches up at the fifteen-minute mark regardless of membrane integrity. Rare oversized nutrients also appear throughout, worth several times a normal pickup." },
        { dot: "#95e5c1", kicker: "Toolbar · Stats", title: "Track your build live", desc: "The Stats panel in the toolbar lists every attribute you've actually upgraded — speed, resistance, evasion, regeneration and more — plus the level, cooldown, and key for each unlocked ability, updating as the run goes on." },
        { dot: "#ff6b57", kicker: "Emergent · shifting threat", title: "The danger changes character", desc: "Immune cell contact damage is higher early and noticeably softer late; chemo and targeted therapy run the exact opposite curve — mild early, the dominant threat late. The whole run shifts from \"being hunted\" to \"the environment itself turning against you.\"" },
        { dot: "#c48ce0", kicker: "Cytokine storm · trap field", title: "Molecular traps in the storm", desc: "Whenever a cytokine storm hits, a scatter of small cytokine molecules drifts across the arena and stings on contact — an active dodging layer on top of the storm's usual buffs. Nutrients are also worth more while a storm is live, making a run through the trap field a real risk-reward call." }
      ]
    }
  };

  const fmtTime = (seconds) => {
    const s = Math.max(0, Math.floor(seconds));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${m}:${r < 10 ? "0" : ""}${r}`;
  };

  /* ---------------------------------------------------------------- */
  /* Settings persistence — declared early: the settings panel's       */
  /* markup below reads these values while it's being built             */
  /* ---------------------------------------------------------------- */
  const SETTINGS_KEY = "xx-rogue-cell-settings";
  const DEFAULT_SETTINGS = { musicVol: 0.35, sfxVol: 0.6, muted: false, shake: true, particles: "normal", lastMode: "survival" };
  const loadSettings = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || "null");
      if (raw && typeof raw === "object") return { ...DEFAULT_SETTINGS, ...raw };
    } catch (_e) { /* ignore */ }
    return { ...DEFAULT_SETTINGS };
  };
  const saveSettings = () => {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch (_e) { /* ignore */ }
  };
  let settings = loadSettings();
  let selectedMode = ["survival", "story", "rush"].includes(settings.lastMode) ? settings.lastMode : "survival";

  /* ---------------------------------------------------------------- */
  /* Icons — 24px stroke set shared by toolbar, HUD and cards           */
  /* ---------------------------------------------------------------- */
  const ICONS = {
    pause: '<path d="M8 5v14M16 5v14"/>',
    play: '<path d="M7 4.5v15l12-7.5z"/>',
    restart: '<path d="M5 12a7 7 0 1 0 2.2-5.1M5 4v4h4"/>',
    stats: '<path d="M4 20h16M7 16v-5M12 16V6M17 16v-8"/>',
    codex: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    fullscreen: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    survival: '<circle cx="5" cy="12" r="2.5"/><circle cx="12" cy="12" r="2.5"/><circle cx="19" cy="12" r="2.5"/>',
    story: '<path d="M12 7c-2-2-5-2.5-8-2v13c3-.5 6 0 8 2 2-2 5-2.5 8-2V5c-3-.5-6 0-8 2zM12 7v13"/>',
    rush: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    speed: '<path d="M5 6l6 6-6 6M12 6l6 6-6 6"/>',
    hp: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.5"/>',
    stealth: '<path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM4 20L20 4"/>',
    regen: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    resist: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
    xpgain: '<circle cx="12" cy="6.5" r="3.5"/><circle cx="6.5" cy="16.5" r="3.5"/><circle cx="17.5" cy="16.5" r="3.5"/>',
    magnet: '<path d="M5 4h4v8a3 3 0 0 0 6 0V4h4v8a7 7 0 0 1-14 0zM5 8h4M15 8h4"/>',
    evasion: '<path d="M12 21v-9L6 5M12 12l6-7M9 3.5L4.5 7M15 3.5L19.5 7"/>',
    chemoResist: '<rect x="3" y="8" width="18" height="8" rx="4" transform="rotate(-45 12 12)"/><path d="M9.2 9.2l5.6 5.6"/>',
    pulse: '<circle cx="12" cy="12" r="2.5"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="9.5" stroke-dasharray="3 3"/>',
    mitosis: '<circle cx="7.5" cy="12" r="4.5"/><circle cx="16.5" cy="12" r="4.5"/><path d="M7.5 12h.01M16.5 12h.01"/>',
    hijack: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
    shield: '<circle cx="12" cy="12" r="9"/><circle cx="9" cy="12" r="2.5"/><circle cx="15" cy="12" r="2.5"/>',
    storm: '<path d="M4 9h11a3 3 0 1 0-3-3M4 14h14a3 3 0 1 1-3 3M4 19h6"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>'
  };
  const UPGRADE_ICON = { ability_pulse: "pulse", ability_mitosis: "mitosis", ability_hijack: "hijack", pulseUp: "pulse", mitosisUp: "mitosis", hijackUp: "hijack" };
  const icon = (name) => `<svg class="gi" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ""}</svg>`;

  /* ---------------------------------------------------------------- */
  /* DOM scaffolding (toolbar, HUD, overlays)                          */
  /* ---------------------------------------------------------------- */
  root.classList.add("game-viewer");
  canvas.setAttribute("tabindex", "0");

  const toolbar = document.createElement("div");
  toolbar.className = "game-toolbar";
  toolbar.innerHTML = `
    <span class="game-status" data-status>${STR.ready}</span>
    <div class="game-toolbar-controls">
      <button class="btn btn-compact" type="button" data-pause disabled>${icon("pause")}<span>${STR.pauseBtn}</span></button>
      <button class="btn btn-compact game-more-btn" type="button" data-more aria-haspopup="true" aria-expanded="false">${STR.moreBtn}</button>
      <div class="game-actions" data-actions>
        <button class="btn btn-compact" type="button" data-restart>${icon("restart")}<span>${STR.restartBtn}</span></button>
        <button class="btn btn-compact" type="button" data-stats>${icon("stats")}<span>${STR.statsBtn}</span></button>
        <button class="btn btn-compact" type="button" data-codex>${icon("codex")}<span>${STR.codexBtn}</span></button>
        <button class="btn btn-compact" type="button" data-settings>${icon("settings")}<span>${STR.settingsBtn}</span></button>
        <button class="btn btn-compact" type="button" data-fullscreen>${icon("fullscreen")}<span>${STR.fullscreenBtn}</span></button>
      </div>
    </div>`;
  root.insertBefore(toolbar, canvas);

  const rotateHint = document.createElement("div");
  rotateHint.className = "game-rotate-hint";
  rotateHint.innerHTML = `
    <span>${STR.rotateHint}</span>
    <button type="button" data-rotate-dismiss aria-label="${STR.dismissBtn}">&times;</button>`;
  root.insertBefore(rotateHint, canvas);

  const stage = document.createElement("div");
  stage.className = "game-stage";
  canvas.parentElement.insertBefore(stage, canvas);
  stage.appendChild(canvas);

  const panelHead = (title) => `
    <div class="game-drawer-head">
      <p class="game-drawer-title">${title}</p>
      <button class="game-drawer-close" type="button" data-close-panel aria-label="${STR.closeBtn}">${icon("close")}</button>
    </div>`;

  const settingsPanel = document.createElement("div");
  settingsPanel.className = "game-settings";
  settingsPanel.hidden = true;
  settingsPanel.innerHTML = `
    ${panelHead(STR.settingsTitle)}
    <p class="game-settings-title game-stats-subtitle">${STR.settingsAudioTitle}</p>
    <div class="game-settings-rows">
      <div class="game-settings-row"><span>${STR.musicVolLabel}</span><input type="range" min="0" max="1" step="0.05" data-vol="music" value="${settings.musicVol}"></div>
      <div class="game-settings-row"><span>${STR.sfxVolLabel}</span><input type="range" min="0" max="1" step="0.05" data-vol="sfx" value="${settings.sfxVol}"></div>
      <div class="game-settings-row"><span>${STR.muteLabel}</span><input type="checkbox" data-toggle="muted"${settings.muted ? " checked" : ""}></div>
    </div>
    <p class="game-settings-title game-stats-subtitle">${STR.settingsVisualTitle}</p>
    <div class="game-settings-rows">
      <div class="game-settings-row"><span>${STR.shakeLabel}</span><input type="checkbox" data-toggle="shake"${settings.shake ? " checked" : ""}></div>
      <div class="game-settings-row"><span>${STR.particleLabel}</span>
        <select data-select="particles">
          <option value="low"${settings.particles === "low" ? " selected" : ""}>${STR.particleLevels.low}</option>
          <option value="normal"${settings.particles === "normal" ? " selected" : ""}>${STR.particleLevels.normal}</option>
          <option value="high"${settings.particles === "high" ? " selected" : ""}>${STR.particleLevels.high}</option>
        </select>
      </div>
    </div>
    <p class="game-settings-title game-stats-subtitle">${STR.settingsKeysTitle}</p>
    <p class="game-settings-hint">${STR.settingsHint}</p>
    <div class="game-settings-rows" data-settings-rows></div>
    <div class="game-settings-actions">
      <button class="btn btn-compact" type="button" data-settings-reset>${STR.resetKeysBtn}</button>
    </div>`;
  stage.appendChild(settingsPanel);
  settingsPanel.querySelector('[data-vol="music"]').addEventListener("input", (e) => {
    settings.musicVol = Number(e.target.value);
    saveSettings();
    audio.setMusicVolume(settings.musicVol);
  });
  settingsPanel.querySelector('[data-vol="sfx"]').addEventListener("input", (e) => {
    settings.sfxVol = Number(e.target.value);
    saveSettings();
  });
  settingsPanel.querySelector('[data-toggle="muted"]').addEventListener("change", (e) => {
    settings.muted = e.target.checked;
    saveSettings();
    audio.setMuted(settings.muted);
  });
  settingsPanel.querySelector('[data-toggle="shake"]').addEventListener("change", (e) => {
    settings.shake = e.target.checked;
    saveSettings();
  });
  settingsPanel.querySelector('[data-select="particles"]').addEventListener("change", (e) => {
    settings.particles = e.target.value;
    saveSettings();
  });

  const statsPanel = document.createElement("div");
  statsPanel.className = "game-settings game-stats-panel";
  statsPanel.hidden = true;
  statsPanel.innerHTML = `
    ${panelHead(STR.statsTitle)}
    <div class="game-settings-rows" data-stats-rows></div>
    <p class="game-settings-title game-stats-subtitle">${STR.statsAbilitiesTitle}</p>
    <div class="game-settings-rows" data-stats-abilities></div>`;
  stage.appendChild(statsPanel);

  const codexPanel = document.createElement("div");
  codexPanel.className = "game-settings game-codex-panel";
  codexPanel.hidden = true;
  codexPanel.innerHTML = `
    ${panelHead(STR.codexTitle)}
    <p class="game-settings-title game-stats-subtitle">${STR.codexEnemiesTitle}</p>
    <div class="codex-grid" data-codex-enemies></div>
    <p class="game-settings-title game-stats-subtitle">${STR.codexMechanicsTitle}</p>
    <div class="codex-grid" data-codex-mechanics></div>`;
  stage.appendChild(codexPanel);
  const MECHANIC_ICONS = ["mitosis", "hijack", "evasion", "chemoResist", "pulse", "xpgain", "survival", "clock", "stats", "stealth", "storm"];
  const renderCodex = () => {
    const card = (c, art) => `
      <article class="codex-card" style="--dot:${c.dot}">
        ${art}
        <div>
          <h3>${c.title}</h3>
          <p class="codex-kicker">${c.kicker}</p>
          <p>${c.desc}</p>
        </div>
      </article>`;
    codexPanel.querySelector("[data-codex-enemies]").innerHTML = STR.codex.enemies
      .map((c, i) => card(c, `<canvas class="codex-art" width="144" height="144" data-portrait="${i}" aria-hidden="true"></canvas>`)).join("");
    codexPanel.querySelector("[data-codex-mechanics]").innerHTML = STR.codex.mechanics
      .map((c, i) => card(c, `<span class="codex-art">${icon(MECHANIC_ICONS[i])}</span>`)).join("");
  };
  renderCodex();

  const closeAllPanels = () => {
    rebindingKind = null;
    settingsPanel.hidden = true;
    statsPanel.hidden = true;
    codexPanel.hidden = true;
  };
  [settingsPanel, statsPanel, codexPanel].forEach((panel) => {
    panel.querySelector("[data-close-panel]").addEventListener("click", () => {
      closeAllPanels();
      canvas.focus({ preventScroll: true });
    });
  });
  const openSettings = () => {
    const wasHidden = settingsPanel.hidden;
    closeAllPanels();
    rebindingKind = null;
    settingsPanel.hidden = !wasHidden;
    if (!settingsPanel.hidden) renderKeySettings();
    audio.sfx.uiClick();
  };
  const openStats = () => {
    const wasHidden = statsPanel.hidden;
    closeAllPanels();
    statsPanel.hidden = !wasHidden;
    if (!statsPanel.hidden) renderStatsPanel();
    audio.sfx.uiClick();
  };
  const openCodex = () => {
    const wasHidden = codexPanel.hidden;
    closeAllPanels();
    codexPanel.hidden = !wasHidden;
    if (!codexPanel.hidden) paintPortraits();
    audio.sfx.uiClick();
  };

  const ABILITY_ORDER = ["pulse", "mitosis", "hijack"];
  const hud = document.createElement("div");
  hud.className = "game-hud";
  hud.innerHTML = `
    <div class="hud-xp"><div class="hud-xp-fill" data-xp-fill></div></div>
    <div class="hud-hp" data-hp>
      <div class="hud-hp-head"><span class="hud-label">${STR.hp}</span><span class="hud-hp-num" data-hp-num></span></div>
      <div class="hud-hp-bar"><div class="hud-hp-ghost" data-hp-ghost></div><div class="hud-hp-fill" data-hp-fill></div></div>
      <div class="hud-shield" data-shield></div>
    </div>
    <div class="hud-clock">
      <span class="hud-timer" data-timer>0:00</span>
      <div class="hud-acts" data-acts></div>
      <div class="hud-event" data-event aria-live="polite"></div>
      <div class="hud-milestone" data-milestone aria-live="polite"></div>
    </div>
    <div class="hud-meta">
      <span class="hud-level" data-level>${STR.level} 1</span>
      <span class="hud-best" data-best></span>
    </div>
    <div class="hud-abilities" data-abilities>
      ${ABILITY_ORDER.map((kind) => `
      <button class="hud-ability is-locked" type="button" data-ability-btn="${kind}" aria-label="${STR.abilityNames[kind]}" disabled>
        <span class="hud-ability-disc">
          <svg class="hud-ability-ring" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18"/><circle cx="20" cy="20" r="18" pathLength="100" data-ability-ring/></svg>
          ${icon(kind)}
          <span class="hud-ability-wait" data-ability-wait></span>
          <kbd data-ability-key="${kind}"></kbd>
        </span>
        <span class="hud-ability-label">${STR.abilityNames[kind]}</span>
      </button>`).join("")}
    </div>
    <div class="game-joystick" data-joystick role="button" aria-label="${STR.joystickLabel}">
      <div class="game-joystick-knob" data-joystick-knob></div>
    </div>
    <div class="hud-vignette" data-vignette aria-hidden="true"></div>`;
  stage.appendChild(hud);

  const overlay = document.createElement("div");
  overlay.className = "game-overlay";
  stage.appendChild(overlay);

  /* ---------------------------------------------------------------- */
  /* Sizing                                                             */
  /* ---------------------------------------------------------------- */
  let W = 0, H = 0, DPR = 1;
  const resize = () => {
    const rect = stage.getBoundingClientRect();
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    canvas.width = Math.round(W * DPR);
    canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  };
  window.addEventListener("resize", resize, { passive: true });

  /* ---------------------------------------------------------------- */
  /* Utility                                                            */
  /* ---------------------------------------------------------------- */
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  const palette = {
    mint: "149, 229, 193",
    coral: "255, 107, 87",
    ivory: "241, 239, 231",
    gold: "234, 196, 122",
    violet: "196, 140, 224",
    rose: "216, 158, 168",
    nightSoft: "14, 27, 24"
  };
  const rgba = (tone, a) => `rgba(${palette[tone]}, ${a})`;

  /* ---------------------------------------------------------------- */
  /* Game state                                                         */
  /* ---------------------------------------------------------------- */
  const BEST_KEY = "xx-rogue-cell-best";
  const DEFAULT_BEST = { survival: { time: 0, level: 1, nutrients: 0 }, rush: { cleared: false, bestTime: 0 } };
  const loadBest = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(BEST_KEY) || "null");
      if (raw && raw.survival && raw.rush) return raw;
      // migrate the old flat { time, level, nutrients } shape from before modes existed
      if (raw && typeof raw.time === "number") return { survival: raw, rush: { ...DEFAULT_BEST.rush } };
    } catch (_e) { /* ignore */ }
    return { survival: { ...DEFAULT_BEST.survival }, rush: { ...DEFAULT_BEST.rush } };
  };
  const saveBest = (record) => {
    try { localStorage.setItem(BEST_KEY, JSON.stringify(record)); } catch (_e) { /* ignore */ }
  };
  let best = loadBest();

  /* ---------------------------------------------------------------- */
  /* Audio — fully procedural (Web Audio API), no external files       */
  /* ---------------------------------------------------------------- */
  const audio = (() => {
    let ctx = null;
    let musicGain = null;
    let musicNodes = null; // { oscs, gains } for the currently playing ambient pad

    const ensureCtx = () => {
      if (ctx) return ctx;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        musicGain = ctx.createGain();
        musicGain.gain.value = settings.muted ? 0 : settings.musicVol;
        musicGain.connect(ctx.destination);
      } catch (_e) { ctx = null; }
      return ctx;
    };

    const unlock = () => {
      const c = ensureCtx();
      if (c && c.state === "suspended") c.resume().catch(() => {});
    };

    const tone = (freq, dur, type, gain, delay) => {
      try {
        const c = ensureCtx();
        if (!c || settings.muted) return;
        const t0 = c.currentTime + (delay || 0);
        const osc = c.createOscillator();
        osc.type = type || "sine";
        osc.frequency.setValueAtTime(freq, t0);
        const g = c.createGain();
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime((gain ?? 0.2) * settings.sfxVol, t0 + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(t0);
        osc.stop(t0 + dur + 0.02);
      } catch (_e) { /* ignore unsupported/blocked audio */ }
    };

    const noiseBurst = (dur, gain) => {
      try {
        const c = ensureCtx();
        if (!c || settings.muted) return;
        const size = Math.max(1, Math.floor(c.sampleRate * dur));
        const buffer = c.createBuffer(1, size, c.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < size; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
        const src = c.createBufferSource();
        src.buffer = buffer;
        const g = c.createGain();
        g.gain.value = (gain ?? 0.15) * settings.sfxVol;
        src.connect(g);
        g.connect(ctx.destination);
        src.start();
      } catch (_e) { /* ignore */ }
    };

    const sfx = {
      pickup: () => tone(680, 0.09, "sine", 0.18),
      bigPickup: () => { tone(680, 0.1, "sine", 0.2); tone(880, 0.14, "sine", 0.16, 0.05); },
      hit: () => { tone(120, 0.16, "sawtooth", 0.22); noiseBurst(0.08, 0.1); },
      evade: () => tone(920, 0.08, "triangle", 0.12),
      levelUp: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.16, "triangle", 0.15, i * 0.06)); },
      ability: () => tone(400, 0.12, "square", 0.14),
      abilityFail: () => tone(200, 0.1, "square", 0.08),
      enemyDown: () => tone(300, 0.1, "sawtooth", 0.12),
      chemo: () => { tone(90, 0.3, "sawtooth", 0.2); noiseBurst(0.22, 0.16); },
      milestone: () => tone(760, 0.14, "sine", 0.12),
      warn: () => tone(200, 0.18, "square", 0.14),
      uiClick: () => tone(500, 0.05, "sine", 0.08),
      gameOver: () => [400, 340, 260, 180].forEach((f, i) => tone(f, 0.22, "sawtooth", 0.16, i * 0.11))
    };

    // a minimal generative ambient pad, one per organ — three detuned sine oscillators through a
    // slow-sweeping lowpass filter, crossfading whenever the stage changes
    const stageTones = { 1: [110, 165, 220], 2: [98, 147, 196], 3: [87, 130.8, 174.6] };
    const stopMusic = () => {
      if (!musicNodes || !ctx) { musicNodes = null; return; }
      try {
        const t1 = ctx.currentTime + 0.8;
        musicNodes.gains.forEach((g) => g.gain.linearRampToValueAtTime(0, t1));
        musicNodes.oscs.forEach((o) => o.stop(t1 + 0.05));
      } catch (_e) { /* ignore */ }
      musicNodes = null;
    };
    const startMusic = (stage) => {
      const c = ensureCtx();
      if (!c) return;
      stopMusic();
      const freqs = stageTones[stage] || stageTones[1];
      const filter = c.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 900;
      filter.connect(musicGain);
      const oscs = [];
      const gains = [];
      freqs.forEach((f, i) => {
        const osc = c.createOscillator();
        osc.type = "sine";
        osc.frequency.value = f;
        osc.detune.value = (i - 1) * 4;
        const g = c.createGain();
        g.gain.value = 0;
        osc.connect(g);
        g.connect(filter);
        osc.start();
        g.gain.linearRampToValueAtTime(0.055, c.currentTime + 2.2);
        oscs.push(osc);
        gains.push(g);
      });
      const lfo = c.createOscillator();
      lfo.frequency.value = 0.06;
      const lfoGain = c.createGain();
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);
      lfo.start();
      oscs.push(lfo);
      musicNodes = { oscs, gains };
    };

    return {
      unlock,
      sfx,
      startMusic,
      stopMusic,
      setMusicVolume: (v) => { if (musicGain) musicGain.gain.value = settings.muted ? 0 : v; },
      setMuted: (m) => { if (musicGain) musicGain.gain.value = m ? 0 : settings.musicVol; }
    };
  })();

  const KEYBINDS_KEY = "xx-rogue-cell-keys";
  const DEFAULT_KEYBINDS = { pulse: "j", mitosis: "k", hijack: "l" };
  const RESERVED_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "p", "escape", "tab", " ", "enter", "1", "2", "3"]);
  const loadKeyBindings = () => {
    try {
      const raw = JSON.parse(localStorage.getItem(KEYBINDS_KEY) || "null");
      if (raw && raw.pulse && raw.mitosis && raw.hijack) return raw;
    } catch (_e) { /* ignore */ }
    return { ...DEFAULT_KEYBINDS };
  };
  const saveKeyBindings = () => {
    try { localStorage.setItem(KEYBINDS_KEY, JSON.stringify(keyBindings)); } catch (_e) { /* ignore */ }
  };
  let keyBindings = loadKeyBindings();
  let rebindingKind = null;

  // story mode holds each line long enough to read; every cinematic can be skipped
  const bootDuration = () => (state.mode === "story" ? 9 : 2.4);
  const transitionDuration = () => (state.mode === "story" ? 11 : 3.6);
  const DYING_DURATION = 1.15;
  const T_CAP = 40;
  const EXHAUST_AGE = 24;
  const EXHAUST_LINGER = 8;
  const STAGE_DURATION = 300; // 5 minutes per stage: lung -> liver -> brain (scene only — no gameplay scaling is keyed off this)
  const RUN_LIMIT = STAGE_DURATION * 3; // 15 minutes total
  const RUSH_LIMIT = 180; // rush mode: single organ, 3-minute clear
  // chemo is purely probabilistic across the whole run — it never flips to a guaranteed kill, it just
  // keeps getting more likely; a single continuous 0..1 progress value drives every chemo knob
  const chemoLateness = (t) => clamp(t / RUN_LIMIT, 0, 1);
  const chemoKillChance = (t) => 0.1 + chemoLateness(t) * 0.7; // 10% early -> 80% late, never certain
  const STORM_START = 120;
  const STORM_INTERVAL = 48;
  const STORM_DURATION = 12;
  const STORM_TRAP_COUNT = 12;
  const BEACON_START = 75;
  const BEACON_INTERVAL = 21;
  const TARGETED_START = 130;
  const TARGETED_INTERVAL = 68;
  const TARGETED_TRACK = 1.6;
  const TARGETED_LOCK = 0.6;
  // calibrated so a player at base speed (150) and base radius (15) cannot outrun the lock window,
  // but exactly a +20% speed bonus makes it (just barely) survivable — no speed upgrade, no escape
  const TARGETED_RADIUS = 150 * 1.2 * TARGETED_LOCK - 15;
  const TARGETED_DAMAGE_RATIO = 3 / 7; // unresisted, a strike always costs at least 3/7 of current max HP
  const CAF_START = 300; // a pure time threshold — happens to land around the liver-stage transition, not gated by stage
  const CAF_INTERVAL = 60;
  const NET_START = 600; // a pure time threshold — happens to land around the brain-stage transition, not gated by stage
  const NET_INTERVAL = 45;

  const ABILITY_DEFAULTS = {
    pulse: { cooldown: 6, radius: 140 },
    mitosis: { cooldown: 10, duration: 16, count: 1 },
    hijack: { cooldown: 9, radius: 130, duration: 5, count: 1 }
  };
  const ABILITY_UNLOCK_ID = { pulse: "ability_pulse", mitosis: "ability_mitosis", hijack: "ability_hijack" };
  const ABILITY_UP_ID = { pulse: "pulseUp", mitosis: "mitosisUp", hijack: "hijackUp" };
  const UPGRADE_TO_ABILITY_KIND = { ability_pulse: "pulse", ability_mitosis: "mitosis", ability_hijack: "hijack", pulseUp: "pulse", mitosisUp: "mitosis", hijackUp: "hijack" };

  const UPGRADE_ORDER = ["speed", "hp", "stealth", "regen", "resist", "xpgain", "magnet", "evasion", "chemoResist", "ability_pulse", "ability_mitosis", "ability_hijack", "pulseUp", "mitosisUp", "hijackUp", "shield"];
  const MAX_STACKS = { speed: 5, hp: 5, stealth: 4, regen: 3, resist: 4, xpgain: 4, magnet: 3, evasion: 4, chemoResist: 4, ability_pulse: 1, ability_mitosis: 1, ability_hijack: 1, pulseUp: 3, mitosisUp: 3, hijackUp: 3, shield: 2 };

  const freshState = () => ({
    phase: "idle", // idle | boot | running | levelup | paused | dying | gameover | transition
    mode: selectedMode, // survival | story | rush
    t: 0,
    bootTimer: 0,
    transitionTimer: 0,
    dyingTimer: 0,
    choosing: false,
    transitionTarget: 2,
    stage: 1,
    deathCause: "immune", // immune | time
    nutrients: 0,
    milestoneIndex: 0,
    milestoneTimer: 0,
    milestoneText: "",
    eventTimer: 0,
    eventText: "",
    eventTone: "mint",
    stormActive: false,
    stormTimer: 0,
    nextStormT: STORM_START,
    nextBeaconT: BEACON_START,
    nextTargetedT: TARGETED_START,
    nextCafT: CAF_START,
    nextNetT: NET_START,
    nextChemoT: 100,
    autoMitosisTimer: 18,
    auraRegen: 0,
    auraResist: 0,
    auraEvasion: 0,
    auraDetectMult: 1,
    shake: 0,
    pendingUpgrades: [],
    pendingClones: [],
    lastSpawnT: { t: 0, nk: 0, mac: 0 }
  });
  let state = freshState();

  const freshPlayer = () => ({
    x: 0, y: 0, r: 15,
    vx: 0, vy: 0,
    baseSpeed: 150,
    stacks: {},
    hp: 100, maxHp: 100,
    xp: 0, xpToNext: 30, level: 1,
    regen: 0,
    contactResist: 0,
    evasionChance: 0,
    chemoResist: 0,
    xpMult: 1,
    magnetR: 46,
    detectMult: 1,
    invuln: 0,
    hitFlash: 0,
    evadeFlash: 0,
    shieldMax: 0, shield: 0, shieldTimer: 0,
    abilities: { pulse: null, mitosis: null, hijack: null },
    facing: 0
  });
  let player = freshPlayer();

  let enemies = [];
  let nutrients = [];
  let hazards = [];
  let beacons = [];
  let particles = [];
  let decoys = [];
  let strikes = [];
  let auras = [];
  let traps = [];
  let playerTrail = [];

  /* ---------------------------------------------------------------- */
  /* Input                                                              */
  /* ---------------------------------------------------------------- */
  const keys = new Set();
  const touch = { active: false, ox: 0, oy: 0, dx: 0, dy: 0 };
  const STICK_RADIUS = 46;
  const stick = { active: false, ox: 0, oy: 0, dx: 0, dy: 0 };
  const abilityTapped = { pulse: false, mitosis: false, hijack: false };

  const skipCinematic = () => {
    if (state.phase === "boot") state.bootTimer = bootDuration();
    else if (state.phase === "transition") state.transitionTimer = transitionDuration();
    else return false;
    return true;
  };

  window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (rebindingKind) {
      event.preventDefault();
      if (key === "escape") { rebindingKind = null; renderKeySettings(); return; }
      if (!RESERVED_KEYS.has(key)) {
        Object.keys(keyBindings).forEach((k) => { if (keyBindings[k] === key) keyBindings[k] = keyBindings[rebindingKind]; });
        keyBindings[rebindingKind] = key;
        saveKeyBindings();
        syncAbilityKeyLabels();
      }
      rebindingKind = null;
      renderKeySettings();
      return;
    }
    const inRun = !["idle", "gameover"].includes(state.phase);
    const onControl = event.target instanceof Element && event.target.closest("button, input, select, a");
    // outside a run the arrow keys and space keep scrolling the page
    if (inRun && !onControl && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(event.key)) event.preventDefault();
    keys.add(key);
    if (key === keyBindings.pulse) abilityTapped.pulse = true;
    if (key === keyBindings.mitosis) abilityTapped.mitosis = true;
    if (key === keyBindings.hijack) abilityTapped.hijack = true;
    if (key === "escape" && (!settingsPanel.hidden || !statsPanel.hidden || !codexPanel.hidden)) { closeAllPanels(); return; }
    if (key === "tab" && state.phase === "running") { event.preventDefault(); openStats(); return; }
    if (key === "p" || key === "escape") togglePause();
    if (state.phase === "levelup" && ["1", "2", "3"].includes(event.key)) {
      chooseUpgrade(Number(event.key) - 1);
    }
    if (event.repeat || event.key !== "Enter" || onControl) return;
    if (inRun) skipCinematic();
    else if (state.phase === "gameover" || root.contains(event.target)) startRun();
  });
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

  canvas.addEventListener("pointerdown", (event) => {
    canvas.focus({ preventScroll: true });
    if (skipCinematic()) return;
    if (state.phase !== "running") return;
    touch.active = true;
    const rect = canvas.getBoundingClientRect();
    touch.ox = event.clientX - rect.left;
    touch.oy = event.clientY - rect.top;
    touch.dx = 0;
    touch.dy = 0;
  });
  window.addEventListener("pointermove", (event) => {
    if (!touch.active) return;
    const rect = canvas.getBoundingClientRect();
    touch.dx = event.clientX - rect.left - touch.ox;
    touch.dy = event.clientY - rect.top - touch.oy;
  });
  window.addEventListener("pointerup", () => { touch.active = false; touch.dx = 0; touch.dy = 0; });

  const joystick = hud.querySelector("[data-joystick]");
  const joystickKnob = hud.querySelector("[data-joystick-knob]");
  const setJoystickKnob = (x, y) => { joystickKnob.style.transform = `translate(${x}px, ${y}px)`; };
  joystick.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    try { joystick.setPointerCapture(event.pointerId); } catch (_e) { /* ignore */ }
    const rect = joystick.getBoundingClientRect();
    stick.active = true;
    stick.ox = rect.left + rect.width / 2;
    stick.oy = rect.top + rect.height / 2;
    stick.dx = 0;
    stick.dy = 0;
    setJoystickKnob(0, 0);
  });
  joystick.addEventListener("pointermove", (event) => {
    if (!stick.active) return;
    stick.dx = event.clientX - stick.ox;
    stick.dy = event.clientY - stick.oy;
    const len = Math.hypot(stick.dx, stick.dy) || 1;
    const clamped = Math.min(len, STICK_RADIUS);
    setJoystickKnob((stick.dx / len) * clamped, (stick.dy / len) * clamped);
  });
  const releaseJoystick = () => {
    stick.active = false;
    stick.dx = 0;
    stick.dy = 0;
    setJoystickKnob(0, 0);
  };
  joystick.addEventListener("pointerup", releaseJoystick);
  joystick.addEventListener("pointercancel", releaseJoystick);
  joystick.addEventListener("lostpointercapture", releaseJoystick);

  rotateHint.querySelector("[data-rotate-dismiss]").addEventListener("click", () => {
    rotateHint.classList.add("is-dismissed");
  });

  const moveVector = () => {
    let x = 0, y = 0;
    if (keys.has("arrowleft") || keys.has("a")) x -= 1;
    if (keys.has("arrowright") || keys.has("d")) x += 1;
    if (keys.has("arrowup") || keys.has("w")) y -= 1;
    if (keys.has("arrowdown") || keys.has("s")) y += 1;
    if (stick.active) {
      const mag = clamp(Math.hypot(stick.dx, stick.dy) / STICK_RADIUS, 0, 1);
      const len = Math.hypot(stick.dx, stick.dy) || 1;
      return { x: (stick.dx / len) * mag, y: (stick.dy / len) * mag };
    }
    if (touch.active) {
      const mag = clamp(Math.hypot(touch.dx, touch.dy) / 46, 0, 1);
      const len = Math.hypot(touch.dx, touch.dy) || 1;
      x = (touch.dx / len) * mag;
      y = (touch.dy / len) * mag;
      return { x, y };
    }
    const len = Math.hypot(x, y);
    if (len > 0) { x /= len; y /= len; }
    return { x, y };
  };

  /* ---------------------------------------------------------------- */
  /* Overlays                                                           */
  /* ---------------------------------------------------------------- */
  const keycaps = (list) => list.map((k) => `<kbd>${k}</kbd>`).join("");
  const controlsHint = () => (isTouchDevice
    ? `<li>${STR.ctlTouchMove}</li><li>${STR.ctlTouchAbility}</li>`
    : `<li>${keycaps(["W", "A", "S", "D"])}<span>${STR.ctlMove}</span></li>
       <li>${keycaps(["pulse", "mitosis", "hijack"].map((k) => keyBindings[k].toUpperCase()))}<span>${STR.ctlAbility}</span></li>
       <li>${keycaps(["P"])}<span>${STR.ctlPause}</span></li>
       <li>${keycaps(["Tab"])}<span>${STR.ctlStats}</span></li>`);
  const buildSummary = () => {
    const taken = UPGRADE_ORDER.filter((id) => player.stacks[id]);
    if (!taken.length) return "";
    return `
      <p class="game-panel-section-label">${STR.buildTitle}</p>
      <ul class="game-build">${taken.map((id) => `<li>${icon(UPGRADE_ICON[id] || id)}<span>${STR.upgrades[id].name}</span>${player.stacks[id] > 1 ? `<b>×${player.stacks[id]}</b>` : ""}</li>`).join("")}</ul>`;
  };
  // results tick up from zero
  const countUp = () => {
    const run = state;
    const cells = [...overlay.querySelectorAll("[data-count]")].map((el) => ({ el, to: Number(el.dataset.count), time: el.dataset.format === "time" }));
    const show = (p) => cells.forEach((c) => {
      const v = Math.floor(c.to * p);
      c.el.textContent = c.time ? fmtTime(v) : String(v);
    });
    if (reducedMotion) { show(1); return; }
    const begin = performance.now();
    const step = (now) => {
      if (state !== run) return;
      const p = clamp((now - begin) / 900, 0, 1);
      show(1 - (1 - p) ** 3);
      if (p < 1) window.requestAnimationFrame(step);
    };
    show(0);
    window.requestAnimationFrame(step);
  };

  const renderOverlay = () => {
    overlay.dataset.phase = state.phase;
    if (state.phase === "idle") {
      const bestLine = selectedMode === "rush"
        ? (best.rush.cleared ? `<p class="game-panel-best">${STR.rushClearTitle} · ${fmtTime(best.rush.bestTime)}</p>` : "")
        : (best.survival.time > 0 ? `<p class="game-panel-best">${STR.statBest} · ${fmtTime(best.survival.time)} · ${STR.level} ${best.survival.level}</p>` : "");
      const modeCards = ["survival", "story", "rush"].map((m) => `
        <button class="game-card mode-card${m === selectedMode ? " is-selected" : ""}" type="button" data-mode="${m}" aria-pressed="${m === selectedMode}">
          <span class="game-card-icon">${icon(m)}</span>
          <strong>${STR.modeNames[m]}</strong>
          <span class="mode-card-tag">${STR.modeTags[m]}</span>
          <span class="game-card-desc">${STR.modeDescs[m]}</span>
        </button>`).join("");
      overlay.innerHTML = `
        <div class="game-panel game-panel-wide game-panel-start">
          <h3>${STR.startTitle}</h3>
          <p class="game-panel-sub">${STR.startSub}</p>
          <div class="game-card-row" role="group" aria-label="${STR.modeSelectLabel}">${modeCards}</div>
          <div class="game-panel-actions">
            <button class="btn game-panel-btn" type="button" data-start>${icon("play")}${STR.startBtn}</button>
            <button class="btn btn-compact" type="button" data-open-codex>${icon("codex")}${STR.codexBtn}</button>
            <button class="btn btn-compact" type="button" data-open-settings>${icon("settings")}${STR.settingsBtn}</button>
          </div>
          <ul class="game-controls">${controlsHint()}</ul>
          ${bestLine}
        </div>`;
      overlay.querySelector("[data-start]")?.addEventListener("click", startRun);
      overlay.querySelectorAll("[data-mode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          selectedMode = btn.getAttribute("data-mode");
          settings.lastMode = selectedMode;
          saveSettings();
          renderOverlay();
          overlay.querySelector(".game-panel").classList.add("is-settled");
          overlay.querySelector(`[data-mode="${selectedMode}"]`)?.focus({ preventScroll: true });
          audio.sfx.uiClick();
        });
      });
      overlay.querySelector("[data-open-codex]")?.addEventListener("click", openCodex);
      overlay.querySelector("[data-open-settings]")?.addEventListener("click", openSettings);
      overlay.hidden = false;
    } else if (state.phase === "paused") {
      overlay.innerHTML = `
        <div class="game-panel">
          <h3>${STR.pausedTitle}</h3>
          <p class="game-panel-sub">${STR.pausedSub}</p>
          <div class="game-panel-stack">
            <button class="btn game-panel-btn" type="button" data-resume>${icon("play")}${STR.resumeBtn}</button>
            <button class="btn btn-compact" type="button" data-open-stats>${icon("stats")}${STR.statsBtn}</button>
            <button class="btn btn-compact" type="button" data-open-codex>${icon("codex")}${STR.codexBtn}</button>
            <button class="btn btn-compact" type="button" data-open-settings>${icon("settings")}${STR.settingsBtn}</button>
          </div>
        </div>`;
      overlay.querySelector("[data-resume]")?.addEventListener("click", togglePause);
      overlay.querySelector("[data-open-stats]")?.addEventListener("click", openStats);
      overlay.querySelector("[data-open-codex]")?.addEventListener("click", openCodex);
      overlay.querySelector("[data-open-settings]")?.addEventListener("click", openSettings);
      overlay.hidden = false;
    } else if (state.phase === "levelup") {
      const cards = state.pendingUpgrades.map((id, index) => {
        const up = STR.upgrades[id];
        const kind = UPGRADE_TO_ABILITY_KIND[id];
        const max = MAX_STACKS[id] || 1;
        const have = player.stacks[id] || 0;
        const type = ABILITY_UNLOCK_ID[kind] === id ? "active" : kind ? "boost" : "passive";
        const pips = max > 1
          ? `<span class="game-card-pips" aria-label="${have} / ${max}">${Array.from({ length: max }, (_v, i) => `<i class="${i < have ? "is-on" : i === have ? "is-next" : ""}"></i>`).join("")}</span>`
          : "";
        return `<button class="game-card upgrade-card is-${type}" type="button" data-choice="${index}" style="--i:${index}">
          <span class="game-card-head">
            <span class="game-card-icon">${icon(UPGRADE_ICON[id] || id)}</span>
            <span class="game-card-kind">${STR.kinds[type]}${kind ? ` <kbd>${keyBindings[kind].toUpperCase()}</kbd>` : ""}</span>
            <kbd class="game-card-no">${index + 1}</kbd>
          </span>
          <strong>${up.name}</strong>
          <span class="game-card-desc">${up.desc}</span>
          ${pips}
        </button>`;
      }).join("");
      overlay.innerHTML = `
        <div class="game-panel game-panel-wide game-panel-levelup">
          <p class="game-panel-level">${STR.level} ${player.level}</p>
          <h3>${STR.levelupTitle}</h3>
          <p class="game-panel-sub">${isTouchDevice ? STR.levelupSub : STR.levelupKeys}</p>
          <div class="game-card-row">${cards}</div>
        </div>`;
      overlay.querySelectorAll("[data-choice]").forEach((button) => {
        button.addEventListener("click", () => chooseUpgrade(Number(button.getAttribute("data-choice"))));
      });
      overlay.hidden = false;
    } else if (state.phase === "gameover") {
      const timeUp = state.deathCause === "time";
      const isRush = state.mode === "rush";
      let isNewBest = false;
      if (isRush) {
        if (timeUp && (!best.rush.cleared || state.t > best.rush.bestTime)) {
          isNewBest = true;
          best.rush = { cleared: true, bestTime: Math.max(best.rush.bestTime, state.t) };
          saveBest(best);
        }
      } else {
        const record = { time: state.t, level: player.level, nutrients: state.nutrients };
        isNewBest = record.time > best.survival.time;
        if (isNewBest) { best.survival = record; saveBest(best); }
      }
      const title = isRush ? (timeUp ? STR.rushClearTitle : STR.overTitle) : (timeUp ? STR.timeUpTitle : STR.overTitle);
      const sub = isRush ? (timeUp ? STR.rushClearSub : STR.rushFailSub) : (timeUp ? STR.timeUpSub : STR.overSub);
      const bestStat = isRush ? (best.rush.cleared ? fmtTime(best.rush.bestTime) : "—") : fmtTime(best.survival.time);
      overlay.innerHTML = `
        <div class="game-panel game-panel-over${timeUp ? " is-clear" : ""}">
          <h3>${title}</h3>
          <p class="game-panel-sub">${sub}</p>
          <p class="game-result"><span>${STR.statTime}</span><strong data-count="${Math.floor(state.t)}" data-format="time"></strong>${isNewBest ? `<em>${STR.newBest}</em>` : ""}</p>
          <dl class="game-stats">
            <div><dt>${STR.statLevel}</dt><dd data-count="${player.level}"></dd></div>
            <div><dt>${STR.statNutrients}</dt><dd data-count="${state.nutrients}"></dd></div>
            <div><dt>${STR.statBest}</dt><dd>${bestStat}</dd></div>
          </dl>
          ${buildSummary()}
          <div class="game-panel-stack">
            <button class="btn game-panel-btn" type="button" data-restart-panel>${icon("restart")}${STR.restartBtn}</button>
            <button class="btn btn-compact" type="button" data-change-mode>${STR.changeModeBtn}</button>
          </div>
        </div>`;
      overlay.querySelector("[data-restart-panel]")?.addEventListener("click", startRun);
      overlay.querySelector("[data-change-mode]")?.addEventListener("click", backToMenu);
      overlay.hidden = false;
      countUp();
    } else {
      overlay.hidden = true;
      overlay.innerHTML = "";
    }
  };

  const statusEl = toolbar.querySelector("[data-status]");
  const pauseBtn = toolbar.querySelector("[data-pause]");
  const setStatus = () => {
    const phase = state.phase;
    const live = ["running", "boot", "transition", "levelup"].includes(phase);
    const cleared = phase === "gameover" && state.deathCause === "time";
    root.dataset.outcome = cleared ? "clear" : "";
    statusEl.textContent = cleared ? (state.mode === "rush" ? STR.rushClearTitle : STR.timeUpTitle) : live ? STR.running : phase === "paused" ? STR.paused : phase === "gameover" || phase === "dying" ? STR.over : STR.ready;
    root.dataset.phase = phase;
    pauseBtn.disabled = phase !== "running" && phase !== "paused";
    pauseBtn.innerHTML = phase === "paused" ? `${icon("play")}<span>${STR.resumeBtn}</span>` : `${icon("pause")}<span>${STR.pauseBtn}</span>`;
  };

  /* ---------------------------------------------------------------- */
  /* Flow control                                                      */
  /* ---------------------------------------------------------------- */
  // Orientation Lock only takes effect inside fullscreen (and isn't supported at all on iOS Safari) —
  // the rotate-hint banner is the fallback for platforms where this silently does nothing.
  const lockLandscapeIfPossible = () => {
    try {
      const orientation = screen.orientation;
      if (orientation && orientation.lock) orientation.lock("landscape").catch(() => {});
    } catch (_e) { /* ignore unsupported/denied orientation lock */ }
  };

  const requestFullscreenIfPossible = () => {
    try {
      if (!document.fullscreenElement && root.requestFullscreen) {
        const request = root.requestFullscreen();
        if (request && request.then) request.then(() => { if (isTouchDevice) lockLandscapeIfPossible(); }).catch(() => {});
      } else if (isTouchDevice) {
        lockLandscapeIfPossible();
      }
    } catch (_e) { /* ignore unsupported/denied fullscreen */ }
  };

  function startRun() {
    requestFullscreenIfPossible();
    audio.unlock();
    audio.sfx.uiClick();
    state = freshState();
    player = freshPlayer();
    player.x = W / 2;
    player.y = H / 2;
    enemies = [];
    nutrients = [];
    hazards = [];
    beacons = [];
    particles = [];
    decoys = [];
    strikes = [];
    auras = [];
    traps = [];
    playerTrail = [];
    fx = freshFx();
    closeAllPanels();
    state.phase = "boot";
    setStatus();
    renderOverlay();
    canvas.focus({ preventScroll: true });
    audio.startMusic(state.stage);
  }

  function backToMenu() {
    state = freshState();
    player = freshPlayer();
    player.x = W / 2;
    player.y = H / 2;
    [enemies, nutrients, hazards, beacons, particles, decoys, strikes, auras, traps, playerTrail].forEach((list) => { list.length = 0; });
    fx = freshFx();
    setStatus();
    renderOverlay();
    audio.sfx.uiClick();
  }

  function togglePause() {
    if (state.phase === "running") { state.phase = "paused"; }
    else if (state.phase === "paused") { state.phase = "running"; }
    else return;
    setStatus();
    renderOverlay();
    audio.sfx.uiClick();
  }

  function endRun(cause) {
    if (state.phase === "dying" || state.phase === "gameover") return;
    state.deathCause = cause || "immune";
    audio.sfx.gameOver();
    audio.stopMusic();
    if (state.deathCause === "immune") {
      // let the membrane burst before the results come up
      state.phase = "dying";
      state.dyingTimer = 0;
      state.shake = 10;
      flashScreen("coral", 1);
      setStatus();
      renderOverlay();
      return;
    }
    flashScreen("mint", 1);
    finishRun();
  }

  function finishRun() {
    state.phase = "gameover";
    setStatus();
    renderOverlay();
  }

  const updateDying = (dt) => {
    const before = state.dyingTimer;
    state.dyingTimer += dt;
    const rupture = DYING_DURATION * 0.28;
    if (before < rupture && state.dyingTimer >= rupture) {
      burst(player.x, player.y, "mint", 26);
      burst(player.x, player.y, "coral", 16);
      addRing(player.x, player.y, player.r, 150, 0.8, "mint", 4);
      state.shake = 8;
    }
    if (state.dyingTimer >= DYING_DURATION) finishRun();
  };

  const upgradePool = () => {
    const available = UPGRADE_ORDER.filter((id) => {
      const stacks = player.stacks[id] || 0;
      if (stacks >= (MAX_STACKS[id] || 99)) return false;
      const unlockKind = Object.keys(ABILITY_UNLOCK_ID).find((k) => ABILITY_UNLOCK_ID[k] === id);
      if (unlockKind && player.abilities[unlockKind]) return false;
      const upKind = Object.keys(ABILITY_UP_ID).find((k) => ABILITY_UP_ID[k] === id);
      if (upKind && !player.abilities[upKind]) return false;
      return true;
    });
    const pool = available.length ? available : UPGRADE_ORDER;
    const picks = [];
    const copy = pool.slice();
    while (picks.length < 3 && copy.length) {
      const index = Math.floor(Math.random() * copy.length);
      picks.push(copy.splice(index, 1)[0]);
    }
    return picks;
  };

  const openLevelUp = () => {
    state.pendingUpgrades = upgradePool();
    state.phase = "levelup";
    state.choosing = false;
    addRing(player.x, player.y, player.r, 190, 0.8, "mint", 5);
    addRing(player.x, player.y, player.r, 120, 0.6, "gold", 3);
    burst(player.x, player.y, "gold", 16);
    kickMembrane(3);
    setStatus();
    renderOverlay();
    audio.sfx.levelUp();
  };

  function chooseUpgrade(index) {
    const id = state.pendingUpgrades[index];
    if (!id || state.phase !== "levelup" || state.choosing) return;
    state.choosing = true;
    audio.sfx.uiClick();
    player.stacks[id] = (player.stacks[id] || 0) + 1;
    switch (id) {
      case "speed": player.baseSpeed *= 1.1; break;
      case "hp": player.maxHp += 20; player.hp = player.maxHp; break;
      case "stealth": player.detectMult *= 0.88; break;
      case "regen": player.regen += 1.5; break;
      case "resist": player.contactResist = clamp(player.contactResist + 0.15, 0, 0.7); break;
      case "xpgain": player.xpMult += 0.25; break;
      case "magnet": player.magnetR *= 1.4; break;
      case "evasion": player.evasionChance = clamp(player.evasionChance + 0.1, 0, 0.4); break;
      case "chemoResist": player.chemoResist = clamp(player.chemoResist + 0.2, 0, 0.8); break;
      case "ability_pulse": player.abilities.pulse = { timer: 0, ...ABILITY_DEFAULTS.pulse }; break;
      case "ability_mitosis": player.abilities.mitosis = { timer: 0, ...ABILITY_DEFAULTS.mitosis }; break;
      case "ability_hijack": player.abilities.hijack = { timer: 0, ...ABILITY_DEFAULTS.hijack }; break;
      case "pulseUp": player.abilities.pulse.cooldown *= 0.8; player.abilities.pulse.radius += 30; break;
      case "mitosisUp": player.abilities.mitosis.cooldown *= 0.85; player.abilities.mitosis.duration += 6; player.abilities.mitosis.count += 1; break;
      case "hijackUp": player.abilities.hijack.cooldown *= 0.8; player.abilities.hijack.radius += 25; player.abilities.hijack.duration += 2; player.abilities.hijack.count += 1; break;
      case "shield": player.shieldMax += 1; player.shield = player.shieldMax; break;
      default: break;
    }
    // the chosen card lights up for a beat before the run resumes
    const run = state;
    const panel = overlay.querySelector(".game-panel");
    panel?.classList.add("is-chosen");
    panel?.querySelector(`[data-choice="${index}"]`)?.classList.add("is-picked");
    window.setTimeout(() => {
      if (state !== run || state.phase !== "levelup") return;
      state.phase = "running";
      setStatus();
      renderOverlay();
      canvas.focus({ preventScroll: true });
      addRing(player.x, player.y, 70, player.r, 0.4, "gold", 3);
      addText(player.x, player.y, STR.upgrades[id].name, "gold", 14);
    }, reducedMotion ? 0 : 280);
  }

  toolbar.querySelector("[data-restart]").addEventListener("click", startRun);
  toolbar.querySelector("[data-pause]").addEventListener("click", () => {
    if (state.phase === "running" || state.phase === "paused") togglePause();
  });
  toolbar.querySelector("[data-fullscreen]").addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await root.requestFullscreen();
        if (isTouchDevice) lockLandscapeIfPossible();
      } else {
        await document.exitFullscreen();
      }
    } catch (_e) { /* ignore unsupported fullscreen */ }
  });
  root.addEventListener("fullscreenchange", () => {
    window.setTimeout(resize, 60);
    if (!document.fullscreenElement) {
      try { screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); } catch (_e) { /* ignore */ }
    }
  });

  /* ---------------------------------------------------------------- */
  /* Toolbar overflow menu (narrow screens)                            */
  /* ---------------------------------------------------------------- */
  const moreBtn = toolbar.querySelector("[data-more]");
  const actionsMenu = toolbar.querySelector("[data-actions]");
  const closeMoreMenu = () => {
    actionsMenu.classList.remove("is-open");
    moreBtn.setAttribute("aria-expanded", "false");
  };
  moreBtn.addEventListener("click", () => {
    const open = actionsMenu.classList.toggle("is-open");
    moreBtn.setAttribute("aria-expanded", String(open));
  });
  actionsMenu.addEventListener("click", (event) => {
    if (event.target.closest("button")) closeMoreMenu();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!actionsMenu.classList.contains("is-open")) return;
    if (event.target.closest(".game-toolbar-controls")) return;
    closeMoreMenu();
  });

  /* ---------------------------------------------------------------- */
  /* Key binding settings                                              */
  /* ---------------------------------------------------------------- */
  const syncAbilityKeyLabels = () => {
    hud.querySelectorAll("[data-ability-key]").forEach((el) => {
      const kind = el.getAttribute("data-ability-key");
      el.textContent = keyBindings[kind].toUpperCase();
    });
  };

  const renderKeySettings = () => {
    const rows = settingsPanel.querySelector("[data-settings-rows]");
    rows.innerHTML = ABILITY_ORDER.map((kind) => `
      <div class="game-settings-row">
        <span>${STR.abilityNames[kind]}</span>
        <button class="game-key-btn${rebindingKind === kind ? " is-listening" : ""}" type="button" data-rebind="${kind}">${rebindingKind === kind ? STR.pressKeyLabel : keyBindings[kind].toUpperCase()}</button>
      </div>`).join("");
    rows.querySelectorAll("[data-rebind]").forEach((button) => {
      button.addEventListener("click", () => {
        rebindingKind = button.getAttribute("data-rebind");
        renderKeySettings();
      });
    });
  };

  toolbar.querySelector("[data-settings]").addEventListener("click", openSettings);
  settingsPanel.querySelector("[data-settings-reset]").addEventListener("click", () => {
    keyBindings = { ...DEFAULT_KEYBINDS };
    saveKeyBindings();
    syncAbilityKeyLabels();
    renderKeySettings();
  });
  syncAbilityKeyLabels();

  /* ---------------------------------------------------------------- */
  /* Attribute panel — a running record of every stat the run has boosted */
  /* ---------------------------------------------------------------- */
  const renderStatsPanel = () => {
    const rows = statsPanel.querySelector("[data-stats-rows]");
    const abilitiesEl = statsPanel.querySelector("[data-stats-abilities]");
    const stacksOf = (id) => player.stacks[id] || 0;
    const lines = [];
    if (stacksOf("speed")) lines.push([STR.statLabels.speed, `+${Math.round((player.baseSpeed / 150 - 1) * 100)}% (×${stacksOf("speed")})`]);
    if (stacksOf("hp")) lines.push([STR.statLabels.hp, `${player.maxHp} (+${player.maxHp - 100})`]);
    if (stacksOf("regen")) {
      const lateness = clamp(state.t / RUN_LIMIT, 0, 1);
      const baselineRegen = 0.2 + lateness * 1.0;
      lines.push([STR.statLabels.regen, `${(player.regen + baselineRegen + state.auraRegen).toFixed(1)} / s`]);
    }
    if (stacksOf("resist")) lines.push([STR.statLabels.resist, `${Math.round(clamp(player.contactResist + state.auraResist, 0, 0.85) * 100)}%`]);
    if (stacksOf("evasion")) lines.push([STR.statLabels.evasion, `${Math.round(clamp(player.evasionChance + state.auraEvasion, 0, 0.75) * 100)}%`]);
    if (stacksOf("chemoResist")) lines.push([STR.statLabels.chemoResist, `${Math.round(player.chemoResist * 100)}%`]);
    if (stacksOf("xpgain")) lines.push([STR.statLabels.xpgain, `×${player.xpMult.toFixed(2)}`]);
    if (stacksOf("magnet")) lines.push([STR.statLabels.magnet, `${Math.round(player.magnetR)}px`]);
    if (stacksOf("stealth")) lines.push([STR.statLabels.stealth, `-${Math.round((1 - player.detectMult) * 100)}%`]);
    if (player.shieldMax > 0) lines.push([STR.statLabels.shield, `${player.shield} / ${player.shieldMax}`]);
    rows.innerHTML = lines.length
      ? lines.map(([label, val]) => `<div class="game-settings-row"><span>${label}</span><strong>${val}</strong></div>`).join("")
      : `<p class="game-settings-hint">${STR.statsEmpty}</p>`;

    const abilityLines = ABILITY_ORDER.filter((kind) => player.abilities[kind]).map((kind) => {
      const ab = player.abilities[kind];
      const level = (player.stacks[ABILITY_UP_ID[kind]] || 0) + 1;
      const countBadge = (kind === "mitosis" || kind === "hijack") && ab.count > 1 ? ` · ×${ab.count}` : "";
      return `<div class="game-settings-row"><span>${STR.abilityNames[kind]} [${keyBindings[kind].toUpperCase()}]</span><strong>Lv${level} · ${ab.cooldown.toFixed(1)}s${countBadge}</strong></div>`;
    });
    abilitiesEl.innerHTML = abilityLines.length ? abilityLines.join("") : `<p class="game-settings-hint">${STR.statsNoAbilities}</p>`;
  };

  toolbar.querySelector("[data-stats]").addEventListener("click", openStats);
  toolbar.querySelector("[data-codex]").addEventListener("click", openCodex);

  const launchButton = document.querySelector("[data-launch]");
  if (launchButton) {
    launchButton.addEventListener("click", () => {
      startRun();
      stage.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  /* ---------------------------------------------------------------- */
  /* Spawning                                                           */
  /* ---------------------------------------------------------------- */
  const edgeSpawn = (margin) => {
    const side = Math.floor(rand(0, 4));
    if (side === 0) return { x: rand(0, W), y: -margin };
    if (side === 1) return { x: rand(0, W), y: H + margin };
    if (side === 2) return { x: -margin, y: rand(0, H) };
    return { x: W + margin, y: rand(0, H) };
  };

  const tCellCount = () => enemies.reduce((n, e) => n + (e.type === "t" ? 1 : 0), 0);

  const spawnTCell = (pos) => {
    if (tCellCount() >= T_CAP) return;
    const p = pos || edgeSpawn(30);
    enemies.push({
      type: "t", x: p.x, y: p.y, r: 12, speed: rand(70, 92),
      detect: 900, wobble: rand(0, Math.PI * 2), hitCd: 0,
      age: 0, exhausted: false, buffTimer: 0, hijacked: false, hijackTimer: 0
    });
  };
  const spawnNK = () => {
    const pos = edgeSpawn(30);
    enemies.push({
      type: "nk", x: pos.x, y: pos.y, r: 10, speed: rand(46, 58),
      detect: 230, wobble: rand(0, Math.PI * 2), hitCd: 0,
      dashState: "idle", dashTimer: rand(0.5, 1.6), dashVX: 0, dashVY: 0,
      hijacked: false, hijackTimer: 0
    });
  };
  const spawnMacrophage = () => {
    const pos = edgeSpawn(40);
    enemies.push({
      type: "mac", x: pos.x, y: pos.y, r: 22, speed: rand(26, 34),
      detect: 900, wobble: rand(0, Math.PI * 2), hitCd: 0, engulf: 0,
      presentTimer: 0, hijacked: false, hijackTimer: 0
    });
  };
  const spawnChemo = () => {
    // even the earliest zone covers at least a quarter of the arena's area — chemo was never meant to be
    // a small poke — and it only grows larger from there as the run goes on
    const lateness = chemoLateness(state.t);
    const minR = Math.sqrt((W * H) / (4 * Math.PI));
    const r = minR + rand(0, 24) + lateness * Math.max(W, H) * 0.6;
    // best-effort placement: try a few candidate centers and keep the one furthest from any still-active zone
    const margin = Math.min(r * 0.6, Math.min(W, H) * 0.4);
    let bestX = W / 2;
    let bestY = H / 2;
    let bestScore = -Infinity;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const cx = rand(margin, Math.max(margin, W - margin));
      const cy = rand(margin, Math.max(margin, H - margin));
      let score = 0;
      hazards.forEach((hz) => {
        if (hz.phase === "fade") return;
        score = Math.min(score, dist(cx, cy, hz.x, hz.y) - hz.r - r);
      });
      if (score > bestScore) { bestScore = score; bestX = cx; bestY = cy; }
    }
    hazards.push({
      x: bestX, y: bestY,
      r, timer: 1.1, phase: "warn", hitApplied: false, enemyHitApplied: false
    });
  };
  const announceEvent = (text, tone, duration) => {
    state.eventText = text;
    state.eventTone = tone;
    state.eventTimer = duration;
    audio.sfx.warn();
  };
  const spawnBeacon = () => {
    beacons.push({
      x: rand(W * 0.25, W * 0.75), y: rand(H * 0.25, H * 0.75),
      r: 15, life: 26, pulseTimer: 1.5, vx: rand(-14, 14), vy: rand(-14, 14)
    });
    announceEvent(STR.beaconWarn, "gold", 3);
  };
  const spawnNutrient = () => {
    const big = Math.random() < 0.1;
    nutrients.push({
      x: rand(30, W - 30), y: rand(30, H - 30), r: big ? 9 : 5, phase: rand(0, Math.PI * 2), big
    });
  };
  const nutrientValue = (n) => {
    const base = 10 + Math.floor(state.t / 22) * 2;
    const stormBonus = state.stormActive ? 1.4 : 1; // foraging through the storm's trap field pays off
    return Math.round((n && n.big ? base * 3.2 : base) * stormBonus);
  };

  // small drifting cytokine molecules that scatter across the arena for the duration of a storm — a
  // bullet-hell-lite dodge layer, cleared out again the moment the storm subsides
  const spawnStormTraps = () => {
    traps = [];
    for (let i = 0; i < STORM_TRAP_COUNT; i += 1) {
      traps.push({
        x: rand(40, W - 40), y: rand(40, H - 40),
        r: rand(9, 14), hitCd: 0, phase: rand(0, Math.PI * 2),
        vx: rand(-16, 16), vy: rand(-16, 16)
      });
    }
  };

  const spawnDecoy = (count) => {
    const ab = player.abilities.mitosis;
    const duration = ab ? ab.duration : 14;
    const hp = 3 + (ab ? (player.stacks.mitosisUp || 0) : 0);
    for (let i = 0; i < count; i += 1) {
      decoys.push({
        x: player.x + rand(-10, 10), y: player.y + rand(-10, 10), r: player.r * 0.85,
        hp, life: duration, maxLife: duration,
        vx: rand(-40, 40), vy: rand(-40, 40), wanderTimer: rand(0.6, 1.4)
      });
      addLink(player, decoys[decoys.length - 1], "bridge", "mint", 0.6);
    }
  };

  /* ---------------------------------------------------------------- */
  /* Abilities                                                          */
  /* ---------------------------------------------------------------- */
  const PARTICLE_MULT = { low: 0.45, normal: 1, high: 1.7 };
  const burst = (x, y, tone, count) => {
    count = Math.max(1, Math.round(count * (PARTICLE_MULT[settings.particles] ?? 1)));
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      particles.push({
        x, y, vx: Math.cos(angle) * rand(80, 200), vy: Math.sin(angle) * rand(80, 200),
        life: 0.5, maxLife: 0.5, tone, r: rand(1.5, 3)
      });
    }
  };

  // NET fields wade-drag immune cells hard, but the cancer cell slips through mostly unhindered
  const netSlowMultiplier = (x, y, isPlayer) => {
    let mult = 1;
    auras.forEach((a) => {
      if (a.kind === "net" && dist(x, y, a.x, a.y) < a.r) {
        mult = Math.min(mult, isPlayer ? 0.85 : 0.45);
      }
    });
    return mult;
  };

  const useAbility = (kind) => {
    const ab = player.abilities[kind];
    if (!ab || ab.timer > 0) return;
    if (kind === "pulse") {
      ab.timer = ab.cooldown;
      audio.sfx.ability();
      player.invuln = Math.max(player.invuln, 0.25);
      state.shake = Math.max(state.shake, 6);
      enemies.forEach((enemy) => {
        if (enemy.hijacked) return;
        const d = dist(player.x, player.y, enemy.x, enemy.y);
        if (d < ab.radius) {
          const push = (1 - d / ab.radius) * 260;
          const angle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
          const pushX = Math.cos(angle) * push * 0.05 * 6;
          const pushY = Math.sin(angle) * push * 0.05 * 6;
          enemy.x += pushX;
          enemy.y += pushY;
          // the hit box moves at once, the drawing slides after it
          enemy.kx = (enemy.kx || 0) - pushX;
          enemy.ky = (enemy.ky || 0) - pushY;
          enemy.stun = 0.9;
        }
      });
      burst(player.x, player.y, "mint", 20);
      addRing(player.x, player.y, player.r, ab.radius, 0.45, "mint", 8);
      addRing(player.x, player.y, player.r, ab.radius * 0.7, 0.6, "ivory", 3);
      flashScreen("mint", 0.35);
      kickMembrane(5);
    } else if (kind === "mitosis") {
      ab.timer = ab.cooldown;
      audio.sfx.ability();
      spawnDecoy(ab.count);
      burst(player.x, player.y, "mint", 14);
    } else if (kind === "hijack") {
      // a signal beacon always takes priority when in range; otherwise hijack only ever turns T cells,
      // and higher tiers can turn several at once in a single activation
      let bestBeacon = null;
      let bestBeaconDist = ab.radius;
      beacons.forEach((b) => {
        const d = dist(player.x, player.y, b.x, b.y);
        if (d < bestBeaconDist) { bestBeaconDist = d; bestBeacon = b; }
      });
      if (bestBeacon) {
        ab.timer = ab.cooldown;
        audio.sfx.ability();
        beacons = beacons.filter((b) => b !== bestBeacon);
        burst(bestBeacon.x, bestBeacon.y, "gold", 18);
        addLink(player, bestBeacon, "bolt", "gold", 0.45);
        addRing(bestBeacon.x, bestBeacon.y, 10, 80, 0.5, "gold", 5);
        gainXP(20);
        return;
      }
      const targets = enemies
        .filter((enemy) => enemy.type === "t" && !enemy.hijacked)
        .map((enemy) => ({ enemy, d: dist(player.x, player.y, enemy.x, enemy.y) }))
        .filter((c) => c.d < ab.radius)
        .sort((a, b) => a.d - b.d)
        .slice(0, ab.count);
      if (!targets.length) {
        burst(player.x, player.y, "ivory", 8);
        addRing(player.x, player.y, player.r, ab.radius, 0.35, "ivory", 1.5); // shows the reach that came up empty
        audio.sfx.abilityFail();
        return;
      }
      ab.timer = ab.cooldown;
      audio.sfx.ability();
      targets.forEach(({ enemy }) => {
        enemy.hijacked = true;
        enemy.hijackTimer = ab.duration;
        enemy.hijackTotal = ab.duration;
        addLink(player, enemy, "bolt", "mint", 0.5);
        addRing(enemy.x, enemy.y, enemy.r * 3, enemy.r, 0.4, "mint", 4);
        enemy.hijackHitCd = 0;
        enemy.stun = 0;
        burst(enemy.x, enemy.y, "mint", 12);
      });
    }
  };

  /* ---------------------------------------------------------------- */
  /* Update                                                             */
  /* ---------------------------------------------------------------- */
  const damagePlayer = (amount) => {
    if (player.invuln > 0) return;
    const totalEvasion = clamp(player.evasionChance + state.auraEvasion, 0, 0.75);
    if (totalEvasion > 0 && Math.random() < totalEvasion) {
      player.invuln = 0.3;
      player.evadeFlash = 0.6;
      addText(player.x, player.y, STR.fxEvade, "gold");
      audio.sfx.evade();
      return;
    }
    if (player.shield > 0) {
      player.shield -= 1;
      player.shieldTimer = 0;
      player.invuln = 0.4;
      player.hitFlash = 0.3;
      state.shake = Math.max(state.shake, 4);
      addRing(player.x, player.y, player.r + 6, player.r + 40, 0.45, "ivory", 5);
      addText(player.x, player.y, STR.fxShield, "ivory");
      return;
    }
    const totalResist = clamp(player.contactResist + state.auraResist, 0, 0.85);
    const actual = amount * (1 - totalResist);
    player.hp -= actual;
    player.invuln = 0.55;
    player.hitFlash = 0.35;
    state.shake = Math.max(state.shake, Math.min(10, amount * 0.7));
    burst(player.x, player.y, "coral", 8);
    addText(player.x, player.y, `-${Math.max(1, Math.round(actual))}`, "coral", actual > 14 ? 18 : 14);
    flashScreen("coral", clamp(actual / 30, 0.15, 0.8));
    kickMembrane(4);
    audio.sfx.hit();
    if (player.hp <= 0) { player.hp = 0; endRun("immune"); }
  };

  // targeted therapy bypasses invulnerability, evasion, and shielding — only positioning can dodge it,
  // and membrane resistance still blunts the hit since that isn't a dodge, just a damage reduction
  const damagePlayerForced = (amount) => {
    const totalResist = clamp(player.contactResist + state.auraResist, 0, 0.85);
    const actual = amount * (1 - totalResist);
    player.hp -= actual;
    player.invuln = Math.max(player.invuln, 0.3);
    player.hitFlash = 0.4;
    state.shake = Math.max(state.shake, 9);
    burst(player.x, player.y, "violet", 14);
    addText(player.x, player.y, `-${Math.max(1, Math.round(actual))}`, "violet", 20);
    flashScreen("violet", 1);
    kickMembrane(6);
    audio.sfx.hit();
    if (player.hp <= 0) { player.hp = 0; endRun("immune"); }
  };

  const gainXP = (amount) => {
    player.xp += amount * player.xpMult;
    // xp earned while the run is already stopping is kept, but can't reopen the mutation panel
    while (state.phase === "running" && player.xp >= player.xpToNext) {
      player.xp -= player.xpToNext;
      player.xpToNext = Math.round(player.xpToNext * 1.32 + 6);
      player.level += 1;
      openLevelUp();
      return; // pause and let the level-up flow continue via chooseUpgrade
    }
  };

  const triggerClone = (x, y) => {
    if (tCellCount() >= T_CAP) return;
    state.pendingClones.push({ x: x + rand(-24, 24), y: y + rand(-24, 24), timer: 1.1 });
  };

  const beginTransition = (targetStage) => {
    state.phase = "transition";
    state.transitionTimer = 0;
    state.transitionTarget = targetStage;
    state.stage = targetStage;
    enemies = [];
    hazards = [];
    beacons = [];
    strikes = [];
    auras = [];
    traps = [];
    state.pendingClones = [];
    player.x = W / 2; // the cinematic leaves the cell in the middle of the new organ
    player.y = H / 2;
    playerTrail = [];
    fx = freshFx();
    announceEvent(STR.metastasisWarn, "gold", 3.4);
    setStatus();
    renderOverlay();
    audio.startMusic(targetStage);
  };

  const updateBoot = (dt) => {
    state.bootTimer += dt;
    if (state.bootTimer >= bootDuration()) {
      state.phase = "running";
      setStatus();
      renderOverlay();
    }
  };

  const updateTransition = (dt) => {
    state.transitionTimer += dt;
    if (state.transitionTimer >= transitionDuration()) {
      state.phase = "running";
      setStatus();
      renderOverlay();
    }
  };

  const update = (dt) => {
    state.t += dt;

    const runLimit = state.mode === "rush" ? RUSH_LIMIT : RUN_LIMIT;
    if (state.t >= runLimit) {
      endRun("time");
      return;
    }
    // rush mode stays in a single organ the whole time — no stage transitions
    if (state.mode !== "rush" && state.stage < 3 && state.t >= state.stage * STAGE_DURATION) {
      beginTransition(state.stage + 1);
      return;
    }

    // difficulty schedule — every scaling knob below runs off total elapsed time, not the current stage;
    // stage only ever changes the scene (organ, background tint, transition banner)
    const t = state.t;
    const lateness = clamp(t / RUN_LIMIT, 0, 1); // 0 at the start of the run, 1 at the 15-minute mark
    const lateGameSpawnMult = 1 + lateness * 0.9; // immune spawns thin out continuously as the run goes on
    // the threat profile shifts over the run: immune cells hit harder early, then hand off to chemo and
    // targeted therapy as the primary damage sources late
    const immuneDmgMult = 1.3 - lateness * 0.7;
    const tInterval = clamp(2.3 - t * 0.012, 0.75, 2.3) * lateGameSpawnMult;
    state.lastSpawnT.t += dt;
    if (state.lastSpawnT.t >= tInterval) { state.lastSpawnT.t = 0; spawnTCell(); }

    if (t > 30) {
      const nkInterval = clamp(3.4 - (t - 30) * 0.01, 1.6, 3.4) * lateGameSpawnMult;
      state.lastSpawnT.nk += dt;
      if (state.lastSpawnT.nk >= nkInterval) { state.lastSpawnT.nk = 0; spawnNK(); }
    }
    if (t > 65) {
      const macInterval = clamp(5.5 - (t - 65) * 0.012, 3, 5.5) * lateGameSpawnMult;
      state.lastSpawnT.mac += dt;
      if (state.lastSpawnT.mac >= macInterval) { state.lastSpawnT.mac = 0; spawnMacrophage(); }
    }
    if (t > state.nextChemoT) {
      // deliberately irregular: neither the gap nor the burst count follows a fixed schedule, only their
      // averages trend up continuously across the whole run, so early runs see a single zone at a time
      // while late runs see frequent, overlapping waves; a new wave can also start while the last is
      // still resolving
      const lateness = chemoLateness(t);
      const burstCount = 1 + Math.floor(lateness * 4.2);
      for (let i = 0; i < burstCount; i += 1) spawnChemo();
      const baseGap = clamp(8 - lateness * 6.2, 1.8, 8);
      state.nextChemoT = t + baseGap * rand(0.6, 1.6);
    }
    const nutrientCap = Math.round(7 + lateness * 3);
    if (nutrients.length < nutrientCap && Math.random() < dt * (0.9 + lateness * 0.5)) spawnNutrient();

    // late-game beacons
    if (t > state.nextBeaconT && beacons.length === 0) {
      spawnBeacon();
      state.nextBeaconT = t + BEACON_INTERVAL;
    }

    // mid/late-game targeted therapy strikes — rare, powerful, long interval
    if (t > state.nextTargetedT && strikes.length === 0) {
      strikes.push({ x: player.x, y: player.y, phase: "track", timer: TARGETED_TRACK });
      announceEvent(STR.targetedWarn, "violet", 3);
      state.nextTargetedT = t + TARGETED_INTERVAL;
    }

    // cancer-associated fibroblasts (mid-game onward) — a friendly stromal aura that shields and heals nearby
    if (t > state.nextCafT && auras.filter((a) => a.kind === "caf").length === 0) {
      auras.push({ kind: "caf", x: rand(W * 0.2, W * 0.8), y: rand(H * 0.2, H * 0.8), r: 70, life: 32, vx: rand(-10, 10), vy: rand(-10, 10) });
      announceEvent(STR.cafWarn, "rose", 3);
      state.nextCafT = t + CAF_INTERVAL;
    }

    // neutrophil extracellular traps (late-game onward) — a wide sticky field: immune cells wade through it,
    // the cancer cell barely notices, plus stealth + evasion while inside
    if (t > state.nextNetT && auras.filter((a) => a.kind === "net").length === 0) {
      auras.push({ kind: "net", x: rand(W * 0.25, W * 0.75), y: rand(H * 0.25, H * 0.75), r: 150, life: 26, vx: 0, vy: 0 });
      announceEvent(STR.netWarn, "rose", 3);
      state.nextNetT = t + NET_INTERVAL;
    }

    // late-game autonomous proliferation: past 70% of the run, the cell divides on its own even without the Mitosis ability
    if (lateness > 0.7) {
      state.autoMitosisTimer -= dt;
      if (state.autoMitosisTimer <= 0) { state.autoMitosisTimer = 16; spawnDecoy(1); }
    }

    // cytokine storm escalation — the storm itself also scatters small cytokine molecules across the
    // arena as short-lived dodge-hazards, plus a nutrient bonus for anyone bold enough to forage through it
    if (!state.stormActive && t > state.nextStormT) {
      state.stormActive = true;
      state.stormTimer = STORM_DURATION;
      announceEvent(STR.stormWarn, "coral", 3.4);
      state.nextStormT = t + STORM_INTERVAL;
      spawnStormTraps();
    }
    if (state.stormActive) {
      state.stormTimer -= dt;
      if (state.stormTimer <= 0) { state.stormActive = false; traps = []; }
    }
    const stormMult = state.stormActive ? 1.25 : 1;

    traps.forEach((tr) => {
      tr.phase += dt * 3;
      tr.x = clamp(tr.x + tr.vx * dt, tr.r, W - tr.r);
      tr.y = clamp(tr.y + tr.vy * dt, tr.r, H - tr.r);
      if (tr.x <= tr.r || tr.x >= W - tr.r) tr.vx *= -1;
      if (tr.y <= tr.r || tr.y >= H - tr.r) tr.vy *= -1;
      tr.hitCd = Math.max(0, tr.hitCd - dt);
      if (tr.hitCd <= 0 && dist(player.x, player.y, tr.x, tr.y) < tr.r + player.r) {
        damagePlayer(7);
        tr.hitCd = 0.75;
      }
    });

    // pending clonal-expansion reinforcements
    state.pendingClones.forEach((c) => { c.timer -= dt; });
    state.pendingClones = state.pendingClones.filter((c) => {
      if (c.timer <= 0) { spawnTCell({ x: c.x, y: c.y }); burst(c.x, c.y, "ivory", 6); return false; }
      return true;
    });

    // milestones
    const nextMilestone = STR.milestones[state.milestoneIndex];
    if (nextMilestone && t >= nextMilestone.t) {
      state.milestoneText = nextMilestone.text;
      state.milestoneTimer = 3.2;
      state.milestoneIndex += 1;
      audio.sfx.milestone();
    }
    if (state.milestoneTimer > 0) state.milestoneTimer -= dt;
    if (state.eventTimer > 0) state.eventTimer -= dt;

    // player movement
    const move = moveVector();
    const speed = player.baseSpeed * netSlowMultiplier(player.x, player.y, true);
    player.vx = move.x * speed;
    player.vy = move.y * speed;
    if (move.x || move.y) player.facing = Math.atan2(move.y, move.x);
    player.x = clamp(player.x + player.vx * dt, player.r, W - player.r);
    player.y = clamp(player.y + player.vy * dt, player.r, H - player.r);

    // a short fading motion trail, only while moving fast — pure polish, no gameplay effect
    playerTrail.forEach((p) => { p.life -= dt; });
    playerTrail = playerTrail.filter((p) => p.life > 0);
    if (Math.hypot(player.vx, player.vy) > player.baseSpeed * 0.45) {
      playerTrail.push({ x: player.x, y: player.y, life: 0.22, maxLife: 0.22 });
    }

    if (player.invuln > 0) player.invuln -= dt;
    if (player.hitFlash > 0) player.hitFlash -= dt;
    if (player.evadeFlash > 0) player.evadeFlash -= dt;

    // CAFs and NETs — helper stroma the cancer cell can shelter near
    state.auraRegen = 0;
    state.auraResist = 0;
    state.auraEvasion = 0;
    state.auraDetectMult = 1;
    auras.forEach((a) => {
      a.life -= dt;
      a.x = clamp(a.x + a.vx * dt, a.r, W - a.r);
      a.y = clamp(a.y + a.vy * dt, a.r, H - a.r);
      if (a.x <= a.r || a.x >= W - a.r) a.vx *= -1;
      if (a.y <= a.r || a.y >= H - a.r) a.vy *= -1;
      if (dist(player.x, player.y, a.x, a.y) < a.r) {
        if (a.kind === "caf") {
          state.auraRegen += 2.5;
          state.auraResist = Math.max(state.auraResist, 0.2);
        } else if (a.kind === "net") {
          state.auraDetectMult = Math.min(state.auraDetectMult, 0.55);
          state.auraEvasion = Math.max(state.auraEvasion, 0.15);
        }
      }
    });
    auras = auras.filter((a) => a.life > 0);

    // baseline membrane regeneration strengthens continuously over the run, on top of any regen upgrades and aura bonuses
    const baselineRegen = 0.2 + lateness * 1.0;
    const effectiveRegen = player.regen + baselineRegen + state.auraRegen;
    if (effectiveRegen > 0 && player.hp < player.maxHp) player.hp = Math.min(player.maxHp, player.hp + effectiveRegen * dt);
    if (player.shield < player.shieldMax) {
      player.shieldTimer += dt;
      if (player.shieldTimer > 14) { player.shield += 1; player.shieldTimer = 0; }
    }
    Object.keys(player.abilities).forEach((kind) => {
      const ab = player.abilities[kind];
      if (ab && ab.timer > 0) ab.timer -= dt;
    });
    if (abilityTapped.pulse) { abilityTapped.pulse = false; useAbility("pulse"); }
    if (abilityTapped.mitosis) { abilityTapped.mitosis = false; useAbility("mitosis"); }
    if (abilityTapped.hijack) { abilityTapped.hijack = false; useAbility("hijack"); }

    // decoys (mitosis) — persist, wander autonomously, keep splitting enemy aggro
    decoys.forEach((d) => {
      d.life -= dt;
      d.wanderTimer -= dt;
      if (d.wanderTimer <= 0) {
        d.wanderTimer = rand(0.8, 1.8);
        const angle = rand(0, Math.PI * 2);
        d.vx = Math.cos(angle) * rand(30, 60);
        d.vy = Math.sin(angle) * rand(30, 60);
      }
      d.x = clamp(d.x + d.vx * dt, d.r, W - d.r);
      d.y = clamp(d.y + d.vy * dt, d.r, H - d.r);
    });
    decoys.forEach((d) => { if (d.life <= 0 || d.hp <= 0) { burst(d.x, d.y, "mint", 10); d.marked = true; } });
    decoys = decoys.filter((d) => !d.marked);

    // beacons
    beacons.forEach((b) => {
      b.life -= dt;
      b.x = clamp(b.x + b.vx * dt, b.r, W - b.r);
      b.y = clamp(b.y + b.vy * dt, b.r, H - b.r);
      if (b.x <= b.r || b.x >= W - b.r) b.vx *= -1;
      if (b.y <= b.r || b.y >= H - b.r) b.vy *= -1;
      b.pulseTimer -= dt;
      if (b.pulseTimer <= 0) {
        b.pulseTimer = 3.2;
        enemies.forEach((enemy) => {
          if (dist(enemy.x, enemy.y, b.x, b.y) < 190) enemy.buffTimer = Math.max(enemy.buffTimer || 0, 4.5);
        });
      }
    });
    beacons = beacons.filter((b) => b.life > 0);

    // targeted therapy strikes — track the player, lock briefly, then hit hard
    strikes.forEach((s) => {
      s.timer -= dt;
      if (s.phase === "track") {
        s.x = player.x;
        s.y = player.y;
        if (s.timer <= 0) { s.phase = "lock"; s.timer = TARGETED_LOCK; }
      } else if (s.phase === "lock") {
        if (s.timer <= 0) {
          if (dist(player.x, player.y, s.x, s.y) < TARGETED_RADIUS + player.r) {
            damagePlayerForced(player.maxHp * TARGETED_DAMAGE_RATIO);
          }
          burst(s.x, s.y, "violet", 16);
          s.phase = "fade";
          s.timer = 0.6;
        }
      }
    });
    strikes = strikes.filter((s) => s.phase !== "fade" || s.timer > 0);

    // enemies
    enemies.forEach((enemy) => {
      if (enemy.hijacked) {
        enemy.hijackTimer -= dt;
        enemy.hijackHitCd = Math.max(0, (enemy.hijackHitCd || 0) - dt);
        // turned allies actively hunt down other immune cells instead of wandering harmlessly
        let target = null;
        let targetDist = Infinity;
        enemies.forEach((other) => {
          if (other === enemy || other.hijacked) return;
          const d = dist(enemy.x, enemy.y, other.x, other.y);
          if (d < targetDist) { targetDist = d; target = other; }
        });
        if (target) {
          const angle = Math.atan2(target.y - enemy.y, target.x - enemy.x);
          enemy.x += Math.cos(angle) * 96 * dt;
          enemy.y += Math.sin(angle) * 96 * dt;
          if (targetDist < enemy.r + target.r + 4 && enemy.hijackHitCd <= 0) {
            target.marked = true;
            enemy.hijackHitCd = 0.6;
            burst(target.x, target.y, "coral", 10);
            gainXP(6);
          }
        } else {
          enemy.x += Math.cos(enemy.wobble) * 18 * dt;
          enemy.y += Math.sin(enemy.wobble * 1.3) * 18 * dt;
        }
        enemy.wobble += dt * 2;
        enemy.x = clamp(enemy.x, -60, W + 60);
        enemy.y = clamp(enemy.y, -60, H + 60);
        if (enemy.hijackTimer <= 0) { enemy.marked = true; burst(enemy.x, enemy.y, "coral", 14); gainXP(14); }
        return;
      }
      if (enemy.stun > 0) { enemy.stun -= dt; return; }
      if (enemy.buffTimer > 0) enemy.buffTimer -= dt;
      const buffed = enemy.buffTimer > 0;
      const speedMult = (buffed ? 1.3 : 1) * stormMult * netSlowMultiplier(enemy.x, enemy.y, false);
      const detectMult = (buffed ? 1.25 : 1) * stormMult;

      // target selection: player or whichever decoy is currently nearest
      let tx = player.x, ty = player.y, targetIsDecoy = null;
      let bestD = dist(enemy.x, enemy.y, player.x, player.y);
      decoys.forEach((d) => {
        const dd = dist(enemy.x, enemy.y, d.x, d.y);
        if (dd < bestD) { bestD = dd; tx = d.x; ty = d.y; targetIsDecoy = d; }
      });
      const d = bestD;
      const detect = enemy.detect * player.detectMult * state.auraDetectMult * detectMult;
      enemy.wobble += dt * 3;

      if (enemy.type === "t") {
        enemy.age += dt;
        const exhaustAge = EXHAUST_AGE * (1 - lateness * 0.35);
        enemy.exhausted = enemy.age > exhaustAge;
        if (enemy.exhausted && enemy.age > exhaustAge + EXHAUST_LINGER) { enemy.marked = true; return; }
        const exhaustMult = enemy.exhausted ? 0.5 : 1;
        if (d < detect || d < 999) {
          const angle = Math.atan2(ty - enemy.y, tx - enemy.x);
          enemy.x += Math.cos(angle) * enemy.speed * exhaustMult * speedMult * dt;
          enemy.y += Math.sin(angle) * enemy.speed * exhaustMult * speedMult * dt;
        }
      } else if (enemy.type === "nk") {
        if (enemy.dashState === "idle") {
          if (d < detect) {
            enemy.dashTimer -= dt;
            if (enemy.dashTimer <= 0) {
              enemy.dashState = "windup";
              enemy.dashTimer = 0.35;
              enemy.aimX = tx;
              enemy.aimY = ty;
            }
          } else {
            enemy.x += Math.cos(enemy.wobble) * enemy.speed * 0.35 * dt;
            enemy.y += Math.sin(enemy.wobble * 0.7) * enemy.speed * 0.35 * dt;
          }
        } else if (enemy.dashState === "windup") {
          enemy.dashTimer -= dt;
          enemy.aimX = tx;
          enemy.aimY = ty;
          if (enemy.dashTimer <= 0) {
            const angle = Math.atan2(ty - enemy.y, tx - enemy.x);
            enemy.dashVX = Math.cos(angle) * 300 * speedMult;
            enemy.dashVY = Math.sin(angle) * 300 * speedMult;
            enemy.dashState = "dash";
            enemy.dashTimer = 0.42;
          }
        } else if (enemy.dashState === "dash") {
          enemy.x += enemy.dashVX * dt;
          enemy.y += enemy.dashVY * dt;
          enemy.dashTimer -= dt;
          if (enemy.dashTimer <= 0) { enemy.dashState = "idle"; enemy.dashTimer = rand(1.6, 2.6); }
        }
      } else if (enemy.type === "mac") {
        if (enemy.presentTimer > 0) {
          enemy.presentTimer -= dt;
        } else if (d < detect) {
          const angle = Math.atan2(ty - enemy.y, tx - enemy.x);
          enemy.x += Math.cos(angle) * enemy.speed * speedMult * dt;
          enemy.y += Math.sin(angle) * enemy.speed * speedMult * dt;
        }
        enemy.engulf = d < enemy.r + player.r + 6 ? enemy.engulf + dt : Math.max(0, enemy.engulf - dt * 2);
      }

      enemy.x = clamp(enemy.x, -60, W + 60);
      enemy.y = clamp(enemy.y, -60, H + 60);

      // contact resolution: real player takes damage; a decoy absorbs hits but takes its killer down with it
      const overlapPlayer = dist(player.x, player.y, enemy.x, enemy.y) < enemy.r + player.r;
      const overlapDecoy = targetIsDecoy && dist(targetIsDecoy.x, targetIsDecoy.y, enemy.x, enemy.y) < enemy.r + targetIsDecoy.r;
      enemy.hitCd = Math.max(0, enemy.hitCd - dt);
      if (overlapDecoy && enemy.hitCd <= 0) {
        targetIsDecoy.hp -= 1;
        enemy.hitCd = 0.5;
        burst(targetIsDecoy.x, targetIsDecoy.y, "mint", 4);
        if (targetIsDecoy.hp <= 0) {
          enemy.marked = true;
          burst(enemy.x, enemy.y, "coral", 10);
          gainXP(8);
        }
      } else if (overlapPlayer && enemy.hitCd <= 0) {
        if (enemy.type === "t") {
          damagePlayer(9 * immuneDmgMult);
          enemy.marked = true;
          burst(enemy.x, enemy.y, "ivory", 10);
          if (Math.random() < 0.16) { triggerClone(enemy.x, enemy.y); }
        } else if (enemy.type === "nk") {
          if (enemy.dashState === "dash") { damagePlayer(15 * immuneDmgMult); enemy.hitCd = 0.6; } else { damagePlayer(4 * immuneDmgMult); enemy.hitCd = 0.5; }
        } else if (enemy.type === "mac") {
          if (enemy.engulf > 0.9) {
            damagePlayer(26 * immuneDmgMult);
            enemy.engulf = 0;
            enemy.hitCd = 1.1;
            enemy.presentTimer = 1.4;
            const nearbyT = enemies.filter((e) => e.type === "t" && !e.hijacked && e !== enemy && dist(e.x, e.y, enemy.x, enemy.y) < 170);
            if (nearbyT.length) {
              nearbyT.forEach((e) => { e.buffTimer = Math.max(e.buffTimer || 0, 10); });
            } else {
              triggerClone(enemy.x, enemy.y);
              announceEvent(STR.cloneWarn, "gold", 2.6);
            }
          } else {
            damagePlayer(5 * immuneDmgMult);
            enemy.hitCd = 0.5;
          }
        }
      }
    });
    sweepEnemies();

    // hazards — chemo bursts are indiscriminate: they can hit the player, immune cells, decoys, and even
    // turned allies. Every kill is always a coin flip, never a certainty — the odds just climb steadily
    // from 10% toward 80% across the run — and your own hit grows heavier the same way, tempered only by
    // chemoresistance if you've taken it
    hazards.forEach((hz) => {
      hz.timer -= dt;
      if (hz.phase === "warn" && hz.timer <= 0) { hz.phase = "burst"; hz.timer = 0.4; state.shake = Math.max(state.shake, 4); audio.sfx.chemo(); }
      else if (hz.phase === "burst") {
        if (!hz.hitApplied && dist(player.x, player.y, hz.x, hz.y) < hz.r + player.r) {
          const dmg = (16 + chemoLateness(state.t) * 28) * (1 - player.chemoResist);
          damagePlayer(dmg);
          hz.hitApplied = true;
        }
        if (!hz.enemyHitApplied) {
          const killChance = chemoKillChance(state.t);
          enemies.forEach((enemy) => {
            if (dist(enemy.x, enemy.y, hz.x, hz.y) < hz.r + enemy.r && Math.random() < killChance) {
              enemy.marked = true;
              burst(enemy.x, enemy.y, "coral", 10);
              gainXP(6);
              audio.sfx.enemyDown();
            }
          });
          decoys.forEach((d) => {
            if (dist(d.x, d.y, hz.x, hz.y) < hz.r + d.r && Math.random() < killChance) {
              d.marked = true;
              burst(d.x, d.y, "coral", 8);
            }
          });
          hz.enemyHitApplied = true;
        }
        if (hz.timer <= 0) { hz.phase = "fade"; hz.timer = 0.6; }
      }
    });
    decoys = decoys.filter((d) => !d.marked);
    sweepEnemies();
    hazards = hazards.filter((hz) => hz.phase !== "fade" || hz.timer > 0);

    // nutrients — later pickups (and the liver stage) are worth more
    nutrients = nutrients.filter((n) => {
      n.phase += dt * 2;
      const d = dist(player.x, player.y, n.x, n.y);
      if (d < player.magnetR) {
        const angle = Math.atan2(player.y - n.y, player.x - n.x);
        n.x += Math.cos(angle) * 160 * dt;
        n.y += Math.sin(angle) * 160 * dt;
      }
      if (d < player.r + n.r + 4) {
        const value = nutrientValue(n);
        gainXP(value);
        addText(n.x, n.y, `+${Math.round(value * player.xpMult)}`, n.big ? "gold" : "mint", n.big ? 16 : 12);
        if (n.big) addRing(n.x, n.y, 8, 46, 0.45, "gold", 3);
        kickMembrane(n.big ? 3 : 1.4);
        state.nutrients += 1;
        burst(n.x, n.y, n.big ? "gold" : "mint", n.big ? 12 : 6);
        audio.sfx[n.big ? "bigPickup" : "pickup"]();
        return false;
      }
      return true;
    });

    // cull enemies far outside bounds after wandering off (rare)
    enemies = enemies.filter((enemy) => enemy.x > -120 && enemy.x < W + 120 && enemy.y > -120 && enemy.y < H + 120);
  };

  /* ---------------------------------------------------------------- */
  /* Visual effects — presentation only, nothing here feeds back into   */
  /* damage, timing or spawning                                         */
  /* ---------------------------------------------------------------- */
  const TAU = Math.PI * 2;
  const easeOut = (p) => 1 - (1 - p) ** 3;
  const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
  // 0 -> 1 with a small overshoot, used when something appears
  const popIn = (p) => {
    const q = clamp(p ?? 1, 0, 1) - 1;
    return Math.max(0, 1 + 2.2 * q * q * q + 1.2 * q * q);
  };
  const lerpAngle = (a, b, p) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * p;

  let vt = 0; // visual clock: keeps running while a mutation is being chosen, so the scene stays alive
  const SOFT_POINTS = 18;
  const freshFx = () => ({
    rings: [], texts: [], links: [], ghosts: [],
    flash: 0, flashTone: "ivory", storm: 0,
    soft: new Float32Array(SOFT_POINTS), softV: new Float32Array(SOFT_POINTS),
    lagX: 0, lagY: 0, facing: 0, speed: 0
  });
  let fx = freshFx();

  const addRing = (x, y, from, to, life, tone, width = 2) => {
    fx.rings.push({ x, y, from, to, life, maxLife: life, tone, width });
  };
  const addText = (x, y, text, tone, size = 13) => {
    if (fx.texts.length > 24) fx.texts.shift();
    fx.texts.push({ x: x + rand(-7, 7), y, text, tone, size, life: 0.85, maxLife: 0.85 });
  };
  // a and b are live objects, so the link follows both ends while it fades
  const addLink = (a, b, kind, tone, life = 0.45) => {
    fx.links.push({ a, b, kind, tone, life, maxLife: life });
  };
  const flashScreen = (tone, amount) => { fx.flash = Math.max(fx.flash, amount); fx.flashTone = tone; };
  const kickMembrane = (amount) => {
    for (let i = 0; i < SOFT_POINTS; i += 1) fx.softV[i] += rand(-1, 1) * amount;
  };
  const enemyTone = (enemy) => (enemy.hijacked ? "mint" : enemy.type === "nk" ? "coral" : "ivory");
  const sweepEnemies = () => {
    enemies = enemies.filter((enemy) => {
      if (!enemy.marked) return true;
      fx.ghosts.push({ x: enemy.x, y: enemy.y, r: enemy.r, tone: enemyTone(enemy), spin: enemy.wobble, life: 0.5, maxLife: 0.5 });
      return false;
    });
  };

  const updateSoftBody = (dt) => {
    const moving = state.phase === "running";
    const speed = moving ? clamp(Math.hypot(player.vx, player.vy) / player.baseSpeed, 0, 1) : 0;
    fx.speed += (speed - fx.speed) * (1 - Math.exp(-dt * 10));
    fx.facing = lerpAngle(fx.facing, player.facing, 1 - Math.exp(-dt * 12));
    const damp = Math.exp(-dt * 8);
    for (let i = 0; i < SOFT_POINTS; i += 1) {
      const a = (i / SOFT_POINTS) * TAU;
      const rel = a - fx.facing;
      // stretched along the direction of travel, tapering behind
      const target = fx.speed * (0.17 * Math.cos(2 * rel) + 0.06 * Math.cos(rel))
        + 0.045 * Math.sin(a * 3 + vt * 2.6) + 0.03 * Math.sin(a * 5 - vt * 1.9);
      fx.softV[i] = (fx.softV[i] + (target - fx.soft[i]) * 170 * dt) * damp;
      fx.soft[i] = clamp(fx.soft[i] + fx.softV[i] * dt, -0.4, 0.45);
    }
    const follow = 1 - Math.exp(-dt * 7);
    fx.lagX += ((moving ? -player.vx * 0.026 : 0) - fx.lagX) * follow;
    fx.lagY += ((moving ? -player.vy * 0.026 : 0) - fx.lagY) * follow;
  };

  const updateFx = (dt) => {
    vt += dt;
    const grow = (o) => { o.vis = Math.min(1, (o.vis || 0) + dt * 3.4); };
    [nutrients, beacons, traps, decoys, auras, strikes].forEach((list) => list.forEach(grow));
    const settle = Math.exp(-dt * 9);
    enemies.forEach((e) => {
      grow(e);
      const dx = e.x - (e.px ?? e.x);
      const dy = e.y - (e.py ?? e.y);
      if (Math.hypot(dx, dy) > 0.05) {
        const to = Math.atan2(dy, dx);
        e.heading = e.heading === undefined ? to : lerpAngle(e.heading, to, 1 - Math.exp(-dt * 8));
      }
      e.px = e.x;
      e.py = e.y;
      if (e.kx || e.ky) { e.kx *= settle; e.ky *= settle; }
      if (e.type === "nk") {
        e.trail = e.trail || [];
        if (e.dashState === "dash" && !e.hijacked) e.trail.push({ x: e.x, y: e.y });
        else e.trail.shift();
        if (e.trail.length > 9) e.trail.shift();
      }
    });

    const drag = 0.94 ** (dt * 60);
    particles.forEach((p) => {
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      p.vx *= drag; p.vy *= drag;
    });
    particles = particles.filter((p) => p.life > 0);
    if (particles.length > 420) particles.splice(0, particles.length - 420);

    const age = (list) => list.filter((o) => { o.life -= dt; return o.life > 0; });
    fx.rings = age(fx.rings);
    fx.texts = age(fx.texts);
    fx.links = age(fx.links);
    fx.ghosts = age(fx.ghosts);
    fx.flash = Math.max(0, fx.flash - dt * 2.4);
    fx.storm += ((state.stormActive ? 1 : 0) - fx.storm) * (1 - Math.exp(-dt * 2.5));
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 24);
    updateSoftBody(dt);
  };

  /* ---------------------------------------------------------------- */
  /* Rendering                                                          */
  /* ---------------------------------------------------------------- */
  const STAGE_TINT_RGB = { 1: "30, 112, 90", 2: "176, 98, 52", 3: "118, 92, 196" }; // lung / liver / brain
  const STAGE_LINE_RGB = { 1: "149, 229, 193", 2: "234, 170, 118", 3: "186, 160, 236" };
  const STAGE_MOTE_TONE = { 1: "mint", 2: "gold", 3: "violet" };

  // soft glows are drawn from one cached sprite per tone — far cheaper than shadowBlur
  const glowSprites = {};
  const drawGlow = (x, y, r, tone, alpha) => {
    let sprite = glowSprites[tone];
    if (!sprite) {
      sprite = document.createElement("canvas");
      sprite.width = 96;
      sprite.height = 96;
      const g = sprite.getContext("2d");
      const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
      grad.addColorStop(0, rgba(tone, 1));
      grad.addColorStop(0.35, rgba(tone, 0.42));
      grad.addColorStop(1, rgba(tone, 0));
      g.fillStyle = grad;
      g.fillRect(0, 0, 96, 96);
      glowSprites[tone] = sprite;
    }
    const before = ctx.globalAlpha;
    ctx.globalAlpha = before * alpha;
    ctx.drawImage(sprite, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = before;
  };

  // closed smooth curve through n points around (x, y)
  const blobPts = new Float32Array(96);
  const blobPath = (x, y, n, radiusAt) => {
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU;
      const rr = radiusAt(a, i);
      blobPts[i * 2] = x + Math.cos(a) * rr;
      blobPts[i * 2 + 1] = y + Math.sin(a) * rr;
    }
    const lastI = (n - 1) * 2;
    ctx.beginPath();
    ctx.moveTo((blobPts[lastI] + blobPts[0]) / 2, (blobPts[lastI + 1] + blobPts[1]) / 2);
    for (let i = 0; i < n; i += 1) {
      const j = ((i + 1) % n) * 2;
      ctx.quadraticCurveTo(blobPts[i * 2], blobPts[i * 2 + 1], (blobPts[i * 2] + blobPts[j]) / 2, (blobPts[i * 2 + 1] + blobPts[j + 1]) / 2);
    }
    ctx.closePath();
  };
  // stained-membrane look: thin cytoplasm, bright edge
  const paintMembrane = (x, y, r, tone, alpha = 1, width = 1.6) => {
    const g = ctx.createRadialGradient(x, y, r * 0.15, x, y, r * 1.15);
    g.addColorStop(0, rgba(tone, 0.1 * alpha));
    g.addColorStop(0.65, rgba(tone, 0.17 * alpha));
    g.addColorStop(1, rgba(tone, 0.46 * alpha));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = rgba(tone, 0.88 * alpha);
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const disc = (x, y, r, style) => {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), 0, TAU);
    ctx.fillStyle = style;
    ctx.fill();
  };
  const ring = (x, y, r, style, width = 1.5, from = 0, to = TAU) => {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), from, to);
    ctx.strokeStyle = style;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const nucleus = (x, y, r, tone, alpha = 1) => {
    disc(x, y, r, rgba(tone, 0.5 * alpha));
    ring(x, y, r, rgba(tone, 0.75 * alpha), 1);
    disc(x - r * 0.25, y - r * 0.2, r * 0.3, rgba(tone, 0.8 * alpha));
  };

  /* ---- Tissue backdrop: one pre-rendered image per organ ---- */
  const TISSUE_PAD = 40;
  let tissue = null;
  let tissueKey = "";
  let axons = [];
  const paintLung = (g, w, h, line) => {
    // packed alveoli
    const placed = [];
    for (let i = 0; i < 1100 && placed.length < 190; i += 1) {
      const c = { x: rand(0, w), y: rand(0, h), r: rand(15, 60) * (1 - i / 1800) };
      if (placed.some((p) => dist(p.x, p.y, c.x, c.y) < p.r + c.r + 4)) continue;
      placed.push(c);
      const wob = rand(0, TAU);
      [1, 0.86].forEach((k, layer) => {
        g.beginPath();
        for (let s = 0; s <= 40; s += 1) {
          const a = (s / 40) * TAU;
          const rr = c.r * k * (1 + 0.05 * Math.sin(a * 3 + wob));
          g.lineTo(c.x + Math.cos(a) * rr, c.y + Math.sin(a) * rr);
        }
        g.closePath();
        if (layer === 0) { g.fillStyle = `rgba(${line}, 0.022)`; g.fill(); }
        g.strokeStyle = `rgba(${line}, ${layer === 0 ? 0.13 : 0.05})`;
        g.lineWidth = layer === 0 ? 1.2 : 1;
        g.stroke();
      });
    }
  };
  const paintLiver = (g, w, h, line) => {
    // hexagonal lobules around a central vein
    const s = 62;
    const stepX = s * Math.sqrt(3);
    for (let row = -1; row * s * 1.5 < h + s; row += 1) {
      for (let col = -1; col * stepX < w + stepX; col += 1) {
        const cx = col * stepX + (row % 2 ? stepX / 2 : 0) + rand(-4, 4);
        const cy = row * s * 1.5 + rand(-4, 4);
        g.beginPath();
        for (let i = 0; i < 6; i += 1) {
          const a = (i / 6) * TAU + Math.PI / 6;
          g.lineTo(cx + Math.cos(a) * s * 0.94, cy + Math.sin(a) * s * 0.94);
        }
        g.closePath();
        g.fillStyle = `rgba(${line}, ${rand(0.006, 0.032)})`;
        g.fill();
        g.strokeStyle = `rgba(${line}, 0.11)`;
        g.lineWidth = 1.2;
        g.stroke();
        for (let i = 0; i < 14; i += 1) {
          const a = (i / 14) * TAU + rand(-0.1, 0.1);
          const mid = a + rand(-0.16, 0.16);
          g.beginPath();
          g.moveTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11);
          g.quadraticCurveTo(cx + Math.cos(mid) * s * 0.45, cy + Math.sin(mid) * s * 0.45, cx + Math.cos(a) * s * 0.76, cy + Math.sin(a) * s * 0.76);
          g.strokeStyle = `rgba(${line}, 0.05)`;
          g.stroke();
        }
        g.beginPath();
        g.arc(cx, cy, 7, 0, TAU);
        g.strokeStyle = `rgba(${line}, 0.18)`;
        g.stroke();
      }
    }
  };
  const paintBrain = (g, w, h, line) => {
    // neurons with branching processes; the paths are kept so signals can travel along them
    const count = Math.round(clamp((w * h) / 42000, 7, 26));
    for (let n = 0; n < count; n += 1) {
      const sx = rand(0, w);
      const sy = rand(0, h);
      const arms = Math.round(rand(4, 6));
      for (let k = 0; k < arms; k += 1) {
        let a = (k / arms) * TAU + rand(-0.4, 0.4);
        let x = sx;
        let y = sy;
        const path = [{ x, y }];
        const steps = Math.round(rand(8, 16));
        for (let i = 0; i < steps; i += 1) {
          a += rand(-0.36, 0.36);
          const nx = x + Math.cos(a) * 15;
          const ny = y + Math.sin(a) * 15;
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(nx, ny);
          g.strokeStyle = `rgba(${line}, ${0.17 * (1 - i / (steps * 1.25))})`;
          g.lineWidth = 2.6 * (1 - i / steps) + 0.6;
          g.stroke();
          if (i > 2 && Math.random() < 0.22) {
            const b = a + (Math.random() < 0.5 ? 0.8 : -0.8);
            g.beginPath();
            g.moveTo(nx, ny);
            g.lineTo(nx + Math.cos(b) * 24, ny + Math.sin(b) * 24);
            g.lineWidth = 0.8;
            g.stroke();
          }
          x = nx;
          y = ny;
          path.push({ x, y });
        }
        axons.push(path);
      }
      g.beginPath();
      g.arc(sx, sy, rand(6, 10), 0, TAU);
      g.fillStyle = `rgba(${line}, 0.15)`;
      g.fill();
    }
  };
  const buildTissue = (organ) => {
    const w = W + TISSUE_PAD * 2;
    const h = H + TISSUE_PAD * 2;
    tissue = document.createElement("canvas");
    tissue.width = Math.round(w * DPR);
    tissue.height = Math.round(h * DPR);
    const g = tissue.getContext("2d");
    g.scale(DPR, DPR);
    g.fillStyle = "#07110f";
    g.fillRect(0, 0, w, h);
    const wash = g.createRadialGradient(w * 0.5, h * 0.44, 20, w * 0.5, h * 0.5, Math.max(w, h) * 0.66);
    wash.addColorStop(0, `rgba(${STAGE_TINT_RGB[organ]}, 0.34)`);
    wash.addColorStop(1, `rgba(${STAGE_TINT_RGB[organ]}, 0.03)`);
    g.fillStyle = wash;
    g.fillRect(0, 0, w, h);
    axons = [];
    ({ 1: paintLung, 2: paintLiver, 3: paintBrain })[organ](g, w, h, STAGE_LINE_RGB[organ]);
    // darken the rim so threats entering from the edge stand out
    const rim = g.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.52);
    rim.addColorStop(0, "rgba(7, 17, 15, 0)");
    rim.addColorStop(1, "rgba(7, 17, 15, 0.82)");
    g.fillStyle = rim;
    g.fillRect(0, 0, w, h);
  };

  let ambientMotes = [];
  let ambientMoteKey = "";
  const regenAmbientMotes = () => {
    const count = Math.round(22 * (PARTICLE_MULT[settings.particles] ?? 1));
    ambientMotes = Array.from({ length: count }, () => ({
      ax: rand(0, W), ay: rand(0, H), r: rand(1, 3.6), depth: rand(0.3, 1),
      speed: rand(0.6, 1.4), phase: rand(0, TAU)
    }));
  };
  const ensureTissue = () => {
    const key = `${state.stage}:${W}x${H}@${DPR}`;
    if (tissueKey !== key) { buildTissue(state.stage); tissueKey = key; }
    return key;
  };
  const drawBackground = () => {
    const key = ensureTissue();
    // the tissue shifts slightly against the player's movement
    const px = reducedMotion ? 0 : -(player.x / W - 0.5) * TISSUE_PAD * 1.4;
    const py = reducedMotion ? 0 : -(player.y / H - 0.5) * TISSUE_PAD * 1.4;
    ctx.drawImage(tissue, px - TISSUE_PAD, py - TISSUE_PAD, W + TISSUE_PAD * 2, H + TISSUE_PAD * 2);

    if (state.stage === 3 && axons.length) {
      for (let i = 0; i < 9; i += 1) {
        const clock = vt / 1.7 + i * 0.37;
        const path = axons[(i * 11 + Math.floor(clock) * 7) % axons.length];
        const at = (clock % 1) * (path.length - 1);
        const p = path[Math.floor(at)];
        const q = path[Math.min(path.length - 1, Math.floor(at) + 1)];
        const f = at % 1;
        const sx = p.x + (q.x - p.x) * f + px - TISSUE_PAD;
        const sy = p.y + (q.y - p.y) * f + py - TISSUE_PAD;
        drawGlow(sx, sy, 11, "violet", 0.7 * Math.sin((clock % 1) * Math.PI));
        disc(sx, sy, 1.5, rgba("ivory", 0.75 * Math.sin((clock % 1) * Math.PI)));
      }
    }

    const moteKey = `${key}:${settings.particles}`;
    if (ambientMoteKey !== moteKey) { regenAmbientMotes(); ambientMoteKey = moteKey; }
    const tone = STAGE_MOTE_TONE[state.stage] || "mint";
    ambientMotes.forEach((m) => {
      const x = m.ax + Math.sin(vt * 0.18 * m.speed + m.phase) * 40 + px * m.depth;
      const y = m.ay + Math.cos(vt * 0.13 * m.speed + m.phase) * 28 + py * m.depth;
      disc(x, y, m.r, rgba(tone, 0.07 + 0.12 * m.depth));
    });

    if (fx.storm > 0.01) {
      ctx.fillStyle = rgba("coral", 0.11 * fx.storm);
      ctx.fillRect(0, 0, W, H);
      if (!reducedMotion) {
        ctx.beginPath();
        for (let i = 0; i < 34; i += 1) {
          const speed = 380 + (i % 7) * 70;
          const span = W + 260;
          const x = ((i * 173.3 + vt * speed) % span) - 130;
          const y = ((i * 97.7 + vt * speed * 0.34) % (H + 80)) - 40;
          const len = 26 + (i % 5) * 12;
          ctx.moveTo(x, y);
          ctx.lineTo(x - len, y - len * 0.34);
        }
        ctx.strokeStyle = rgba("coral", 0.2 * fx.storm);
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
    }
  };

  /* ---- Player ---- */
  const drawPlayerCell = (x, y, r, tone, alpha = 1) => {
    drawGlow(x, y, r * 3, tone, 0.26 * alpha);
    blobPath(x, y, SOFT_POINTS, (_a, i) => r * (1 + fx.soft[i]));
    paintMembrane(x, y, r, tone, alpha, 2);
    // organelles drift around the nucleus
    for (let i = 0; i < 5; i += 1) {
      const a = i * 1.9 + vt * (0.35 + i * 0.05);
      const d = r * (0.56 + 0.12 * Math.sin(vt * 1.3 + i * 2));
      disc(x + Math.cos(a) * d + fx.lagX * 0.5, y + Math.sin(a) * d + fx.lagY * 0.5, r * 0.075, rgba("ivory", 0.62 * alpha));
    }
    // irregular nucleus, dragged a little behind the membrane
    const nx = x + fx.lagX - r * 0.08;
    const ny = y + fx.lagY + r * 0.05;
    blobPath(nx, ny, 10, (a) => r * 0.42 * (1 + 0.13 * Math.sin(a * 2 + vt * 0.9) + 0.09 * Math.sin(a * 3 - vt * 0.7)));
    ctx.fillStyle = rgba("coral", 0.62 * alpha);
    ctx.fill();
    ctx.strokeStyle = rgba("coral", 0.95 * alpha);
    ctx.lineWidth = 1;
    ctx.stroke();
    disc(nx - r * 0.1, ny - r * 0.08, r * 0.12, rgba("ivory", 0.55 * alpha));
  };

  // membrane broken into arcs that fly apart; shared by enemy deaths and the player's lysis
  const drawRupture = (x, y, r, tone, p, spin, pieces) => {
    const spread = r * (1 + easeOut(p) * 1.5);
    const alpha = 1 - p;
    drawGlow(x, y, r * (1.4 + p * 1.8), tone, 0.4 * alpha);
    ctx.beginPath();
    for (let i = 0; i < pieces; i += 1) {
      const a = (i / pieces) * TAU + spin + p * 0.7;
      const cx = x + Math.cos(a) * (spread - r);
      const cy = y + Math.sin(a) * (spread - r);
      const half = (Math.PI / pieces) * 0.72 * (1 - p * 0.5);
      ctx.moveTo(cx + Math.cos(a - half) * r, cy + Math.sin(a - half) * r);
      ctx.arc(cx, cy, r, a - half, a + half);
    }
    ctx.strokeStyle = rgba(tone, 0.95 * alpha);
    ctx.lineWidth = 2.2 * alpha + 0.4;
    ctx.stroke();
  };

  const drawPlayer = () => {
    if (state.phase === "dying" || (state.phase === "gameover" && state.deathCause === "immune")) {
      const p = state.phase === "dying" ? clamp(state.dyingTimer / DYING_DURATION, 0, 1) : 1;
      if (p < 0.28) {
        const swell = 1 + easeOut(p / 0.28) * 0.5;
        drawPlayerCell(player.x + rand(-1.5, 1.5), player.y + rand(-1.5, 1.5), player.r * swell, "coral");
      } else {
        const q = clamp((p - 0.28) / 0.72, 0, 1);
        if (q < 1) {
          drawRupture(player.x, player.y, player.r * 1.5, "mint", q, 0.3, 9);
          disc(player.x, player.y, player.r * 0.42 * (1 - q), rgba("coral", 0.8 * (1 - q)));
        }
      }
      return;
    }

    playerTrail.forEach((p) => {
      const k = clamp(p.life / p.maxLife, 0, 1);
      disc(p.x, p.y, player.r * (0.35 + 0.45 * k), rgba("mint", 0.1 * k));
    });

    const hit = clamp(player.hitFlash / 0.35, 0, 1);
    ctx.save();
    if (player.invuln > 0) ctx.globalAlpha = 0.78 + 0.22 * Math.sin(vt * 32);
    drawPlayerCell(player.x, player.y, player.r * (1 + hit * 0.1), hit > 0.35 ? "coral" : "mint");
    ctx.restore();

    if (player.hp / player.maxHp < 0.3) {
      const beat = (vt * 1.5) % 1;
      ring(player.x, player.y, player.r + 5 + beat * 16, rgba("coral", 0.55 * (1 - beat)), 1.6);
    }
    for (let i = 0; i < player.shield; i += 1) {
      const rr = player.r + 8 + i * 5;
      const dir = i % 2 ? -1 : 1;
      for (let k = 0; k < 3; k += 1) {
        const from = vt * 0.9 * dir + (k / 3) * TAU;
        ring(player.x, player.y, rr, rgba("ivory", 0.8), 2, from, from + 1.7);
      }
    }
    if (player.evadeFlash > 0) {
      const p = 1 - clamp(player.evadeFlash / 0.6, 0, 1);
      ring(player.x, player.y, player.r + 6 + easeOut(p) * 22, rgba("gold", 1 - p), 2.4 * (1 - p) + 0.4);
    }
  };

  const drawDecoy = (d) => {
    const left = clamp(d.life / d.maxLife, 0, 1);
    const r = d.r * popIn(d.vis);
    ctx.save();
    ctx.globalAlpha = clamp(left * 3 + 0.25, 0.3, 0.9);
    drawGlow(d.x, d.y, r * 2.3, "mint", 0.16);
    blobPath(d.x, d.y, 12, (a) => r * (1 + 0.07 * Math.sin(a * 3 + vt * 3) + 0.04 * Math.sin(a * 5 - vt * 2)));
    paintMembrane(d.x, d.y, r, "mint", 0.8, 1.4);
    nucleus(d.x, d.y, r * 0.34, "ivory", 0.7);
    // remaining lifetime
    ring(d.x, d.y, r + 5, rgba("mint", 0.5), 1.4, -Math.PI / 2, -Math.PI / 2 + TAU * left);
    ctx.restore();
  };

  /* ---- Immune cells ---- */
  const drawTCell = (e, x, y, tone, core) => {
    const alpha = e.exhausted ? 0.5 : 1;
    const r = e.r * popIn(e.vis) * (e.exhausted ? 0.9 : 1);
    const heading = e.heading ?? 0;
    drawGlow(x, y, r * 2.3, e.buffTimer > 0 ? "gold" : tone, (e.buffTimer > 0 ? 0.42 : 0.15) * alpha);
    // receptors, retracted once exhausted
    const n = 9;
    const reach = r * (e.exhausted ? 0.16 : 0.36);
    ctx.beginPath();
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU + e.wobble * 0.16;
      ctx.moveTo(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95);
      ctx.lineTo(x + Math.cos(a) * (r + reach), y + Math.sin(a) * (r + reach));
    }
    ctx.strokeStyle = rgba(tone, 0.6 * alpha);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU + e.wobble * 0.16;
      const tx = x + Math.cos(a) * (r + reach);
      const ty = y + Math.sin(a) * (r + reach);
      ctx.moveTo(tx + 1.7, ty);
      ctx.arc(tx, ty, 1.7, 0, TAU);
    }
    ctx.fillStyle = rgba(e.buffTimer > 0 ? "gold" : tone, 0.95 * alpha);
    ctx.fill();
    blobPath(x, y, 12, (a) => r * (1 + 0.045 * Math.sin(a * 3 + e.wobble)));
    paintMembrane(x, y, r, tone, alpha, 1.5);
    nucleus(x - Math.cos(heading) * r * 0.14, y - Math.sin(heading) * r * 0.14, r * 0.5, core, alpha);
    // lytic granules gather on the side facing the target
    if (!e.exhausted) {
      for (let i = -1; i <= 1; i += 1) {
        const a = heading + i * 0.42;
        disc(x + Math.cos(a) * r * 0.72, y + Math.sin(a) * r * 0.72, 1.4, rgba(core, 0.95));
      }
    }
  };

  const drawNK = (e, x, y) => {
    const r = e.r * popIn(e.vis);
    const winding = e.dashState === "windup";
    const dashing = e.dashState === "dash";
    (e.trail || []).forEach((p, i, list) => {
      const k = (i + 1) / list.length;
      disc(p.x, p.y, r * (0.4 + 0.5 * k), rgba("coral", 0.15 * k));
    });
    let scale = 1;
    if (winding) {
      const p = clamp(1 - e.dashTimer / 0.35, 0, 1);
      scale = 1 - 0.2 * p;
      ring(x, y, r + 5 + (1 - p) * 22, rgba("coral", 0.3 + 0.65 * p), 2);
      if (e.aimX !== undefined) {
        const a = Math.atan2(e.aimY - y, e.aimX - x);
        const lane = 126; // 300 px/s for 0.42 s
        const g = ctx.createLinearGradient(x, y, x + Math.cos(a) * lane, y + Math.sin(a) * lane);
        g.addColorStop(0, rgba("coral", 0.5 * p));
        g.addColorStop(1, rgba("coral", 0));
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
        ctx.lineTo(x + Math.cos(a) * lane, y + Math.sin(a) * lane);
        ctx.strokeStyle = g;
        ctx.lineWidth = r * 1.3;
        ctx.stroke();
      }
    }
    drawGlow(x, y, r * 2.6, "coral", winding ? 0.55 : dashing ? 0.45 : 0.2);
    ctx.save();
    ctx.translate(x, y);
    if (dashing) {
      const a = Math.atan2(e.dashVY, e.dashVX);
      ctx.rotate(a);
      ctx.scale(1.4, 0.76);
    } else {
      ctx.rotate(e.wobble * 0.22);
    }
    blobPath(0, 0, 20, (_a, i) => r * scale * (i % 4 === 0 ? 1.52 : i % 2 === 0 ? 0.86 : 0.98));
    paintMembrane(0, 0, r, "coral", 1, 1.5);
    nucleus(0, 0, r * 0.4, "ivory", 0.9);
    ctx.restore();
  };

  const drawMacrophage = (e, x, y) => {
    const r = e.r * popIn(e.vis);
    const w = e.wobble;
    const heading = e.heading ?? 0;
    const engulf = clamp(e.engulf / 0.9, 0, 1);
    drawGlow(x, y, r * 2, engulf > 0 ? "coral" : "ivory", 0.12 + engulf * 0.3);
    // pseudopods: slow lobes that reach forward while engulfing
    blobPath(x, y, 24, (a) => r * (0.96 + 0.1 * Math.sin(a * 2 + w * 0.55) + 0.075 * Math.sin(a * 3 - w * 0.4)
      + 0.05 * Math.sin(a * 5 + w * 0.7) + (0.08 + engulf * 0.42) * Math.max(0, Math.cos(a - heading)) ** 3));
    paintMembrane(x, y, r, "ivory", 0.92, 1.8);
    [[0.5, 1.9, 0.17], [0.42, 3.1, 0.13], [0.55, 4.3, 0.15], [0.36, 5.4, 0.1]].forEach(([d, a, size]) => {
      ring(x + Math.cos(a + w * 0.08) * r * d, y + Math.sin(a + w * 0.08) * r * d, r * size, rgba("ivory", 0.42), 1.1);
    });
    // kidney-shaped nucleus
    const nx = x - Math.cos(heading) * r * 0.2;
    const ny = y - Math.sin(heading) * r * 0.2;
    blobPath(nx, ny, 14, (a) => r * 0.38 * (1 - 0.42 * Math.max(0, Math.cos(a - heading)) ** 2));
    ctx.fillStyle = rgba("ivory", 0.5);
    ctx.fill();
    if (engulf > 0) ring(x, y, r + 8, rgba("coral", 0.9), 3, -Math.PI / 2, -Math.PI / 2 + TAU * engulf);
    if (e.presentTimer > 0) {
      const p = 1 - clamp(e.presentTimer / 1.4, 0, 1);
      ring(x, y, r + 6 + easeOut(p) * 60, rgba("gold", 0.8 * (1 - p)), 2.4 * (1 - p) + 0.4);
    }
  };

  const drawEnemy = (e) => {
    const x = e.x + (e.kx || 0);
    const y = e.y + (e.ky || 0);
    if (e.hijacked) {
      drawTCell(e, x, y, "mint", "mint");
      const total = e.hijackTotal || 5;
      ring(x, y, e.r + 10, rgba("mint", 0.85), 2, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(e.hijackTimer / total, 0, 1));
      return;
    }
    if (e.type === "t") drawTCell(e, x, y, "ivory", "coral");
    else if (e.type === "nk") drawNK(e, x, y);
    else drawMacrophage(e, x, y);
    if (e.stun > 0) {
      for (let i = 0; i < 3; i += 1) {
        const a = vt * 5 + (i / 3) * TAU;
        disc(x + Math.cos(a) * (e.r + 7), y + Math.sin(a) * (e.r + 7) * 0.45 - e.r * 0.5, 1.8, rgba("mint", 0.9));
      }
    }
  };

  /* ---- Field objects ---- */
  const drawBeacon = (b) => {
    const r = b.r * popIn(b.vis);
    const alpha = clamp(b.life / 1.2, 0, 1);
    const since = 3.2 - b.pulseTimer;
    // ring travels to the real reach of the buff
    if (since < 0.9) {
      const p = since / 0.9;
      ring(b.x, b.y, r + easeOut(p) * (190 - r), rgba("gold", 0.6 * (1 - p) * alpha), 2.6 * (1 - p) + 0.6);
    }
    drawGlow(b.x, b.y, r * 3, "gold", 0.28 * alpha);
    // dendrites
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * TAU + vt * 0.25;
      const bend = a + Math.sin(vt * 1.6 + i * 1.7) * 0.28;
      const tip = r * (1.75 + 0.22 * Math.sin(vt * 2 + i));
      const mx = b.x + Math.cos(bend) * r * 1.25;
      const my = b.y + Math.sin(bend) * r * 1.25;
      ctx.moveTo(b.x + Math.cos(a) * r * 0.7, b.y + Math.sin(a) * r * 0.7);
      ctx.lineTo(mx, my);
      ctx.lineTo(b.x + Math.cos(bend + 0.2) * tip, b.y + Math.sin(bend + 0.2) * tip);
      ctx.moveTo(mx, my);
      ctx.lineTo(b.x + Math.cos(bend - 0.26) * tip * 0.94, b.y + Math.sin(bend - 0.26) * tip * 0.94);
    }
    ctx.strokeStyle = rgba("gold", 0.8 * alpha);
    ctx.lineWidth = 1.6;
    ctx.stroke();
    blobPath(b.x, b.y, 12, (a) => r * (0.82 + 0.06 * Math.sin(a * 4 + vt * 2)));
    paintMembrane(b.x, b.y, r, "gold", alpha, 1.6);
    nucleus(b.x, b.y, r * 0.34, "gold", alpha);
  };

  const drawTrap = (tr) => {
    const r = tr.r * popIn(tr.vis) * (1 + 0.1 * Math.sin(tr.phase));
    drawGlow(tr.x, tr.y, r * 2.4, "violet", 0.34);
    ctx.save();
    ctx.translate(tr.x, tr.y);
    ctx.rotate(tr.phase * 0.35);
    ctx.beginPath();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * TAU;
      const rr = i % 2 === 0 ? r : r * 0.5;
      if (i === 0) ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      else ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath();
    ctx.fillStyle = rgba("violet", 0.42);
    ctx.fill();
    ctx.strokeStyle = rgba("coral", 0.9);
    ctx.lineWidth = 1.4;
    ctx.stroke();
    disc(0, 0, r * 0.24, rgba("coral", 0.9));
    ctx.restore();
  };

  const drawStrike = (s) => {
    const R = TARGETED_RADIUS;
    if (s.phase === "track") {
      const p = clamp(1 - s.timer / TARGETED_TRACK, 0, 1);
      ring(s.x, s.y, R, rgba("violet", 0.35), 1.4);
      ring(s.x, s.y, R * (1 + (1 - easeOut(p)) * 0.9), rgba("violet", 0.25 + 0.5 * p), 1.6);
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * TAU + (1 - easeOut(p)) * 2.4;
        ring(s.x, s.y, R + 7, rgba("violet", 0.95), 3, a - 0.24, a + 0.24);
      }
      ctx.beginPath();
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * TAU;
        ctx.moveTo(s.x + Math.cos(a) * R * 0.34, s.y + Math.sin(a) * R * 0.34);
        ctx.lineTo(s.x + Math.cos(a) * R * 0.92, s.y + Math.sin(a) * R * 0.92);
      }
      ctx.strokeStyle = rgba("violet", 0.35);
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (s.phase === "lock") {
      // the inner disc closes in on the moment of impact
      const p = clamp(1 - s.timer / TARGETED_LOCK, 0, 1);
      disc(s.x, s.y, R, rgba("violet", 0.1 + 0.16 * p));
      ring(s.x, s.y, R, rgba("violet", 1), 3);
      ring(s.x, s.y, R * (1 - p), rgba("ivory", 0.9), 2);
      drawGlow(s.x, s.y, 26 + 22 * p, "violet", 0.5 + 0.5 * p);
    } else {
      const p = 1 - clamp(s.timer / 0.6, 0, 1);
      drawGlow(s.x, s.y, R * (1.3 + p * 0.5), "violet", 0.9 * (1 - p));
      disc(s.x, s.y, R * (1 - p) * 0.8, rgba("ivory", 0.4 * (1 - p)));
      ring(s.x, s.y, R * (0.5 + easeOut(p) * 0.9), rgba("violet", 1 - p), 7 * (1 - p) + 0.5);
    }
  };

  const drawAura = (a) => {
    const inside = dist(player.x, player.y, a.x, a.y) < a.r;
    const alpha = Math.min(a.vis ?? 1, clamp(a.life / 1.5, 0, 1));
    const R = a.r * (0.7 + 0.3 * easeOut(a.vis ?? 1));
    const tone = a.kind === "caf" ? "rose" : "ivory";
    const g = ctx.createRadialGradient(a.x, a.y, R * 0.1, a.x, a.y, R);
    g.addColorStop(0, rgba(tone, (inside ? 0.24 : 0.14) * alpha));
    g.addColorStop(1, rgba(tone, 0.03 * alpha));
    disc(a.x, a.y, R, g);
    if (a.kind === "caf") {
      ring(a.x, a.y, R, rgba("rose", (inside ? 0.9 : 0.5) * alpha), inside ? 2 : 1.3);
      if (inside) {
        const beat = (vt * 0.8) % 1;
        ring(a.x, a.y, R * (1 - beat), rgba("rose", 0.35 * beat * alpha), 1.4);
      }
      // spindle-shaped fibroblasts
      for (let i = 0; i < 6; i += 1) {
        const ang = (i / 6) * TAU + vt * 0.22;
        ctx.save();
        ctx.translate(a.x + Math.cos(ang) * R * 0.62, a.y + Math.sin(ang) * R * 0.62);
        ctx.rotate(ang + Math.PI / 2 + Math.sin(vt + i) * 0.15);
        ctx.beginPath();
        ctx.moveTo(-21, 0);
        ctx.quadraticCurveTo(0, -10, 21, 0);
        ctx.quadraticCurveTo(0, 10, -21, 0);
        ctx.fillStyle = rgba("rose", 0.3 * alpha);
        ctx.fill();
        ctx.strokeStyle = rgba("rose", 0.85 * alpha);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        disc(0, 0, 3, rgba("rose", 0.95 * alpha));
        ctx.restore();
      }
    } else {
      // tangled chromatin fibres
      ctx.beginPath();
      for (let i = 0; i < 17; i += 1) {
        const a1 = i * 2.399;
        const a2 = a1 + 1.7 + (i % 4) * 0.42;
        const sway = Math.sin(vt * 0.8 + i) * 9;
        ctx.moveTo(a.x + Math.cos(a1) * R * 0.97, a.y + Math.sin(a1) * R * 0.97);
        ctx.quadraticCurveTo(a.x + Math.cos(i * 1.3) * R * 0.32 + sway, a.y + Math.sin(i * 1.3) * R * 0.32 - sway,
          a.x + Math.cos(a2) * R * 0.97, a.y + Math.sin(a2) * R * 0.97);
      }
      ctx.strokeStyle = rgba("ivory", (inside ? 0.34 : 0.22) * alpha);
      ctx.lineWidth = 1.1;
      ctx.stroke();
      for (let i = 0; i < 14; i += 1) {
        const d = R * (0.25 + ((i * 37) % 65) / 100);
        disc(a.x + Math.cos(i * 2.1) * d, a.y + Math.sin(i * 2.1) * d, 1.9, rgba("ivory", 0.5 * alpha));
      }
      ring(a.x, a.y, R, rgba("ivory", 0.35 * alpha), 1.2);
    }
  };

  let hazardStripes = null;
  const stripeFill = () => {
    if (!hazardStripes) {
      const c = document.createElement("canvas");
      c.width = 16;
      c.height = 16;
      const g = c.getContext("2d");
      g.strokeStyle = rgba("coral", 1);
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-4, 12); g.lineTo(12, -4);
      g.moveTo(4, 20); g.lineTo(20, 4);
      g.stroke();
      hazardStripes = ctx.createPattern(c, "repeat");
    }
    return hazardStripes;
  };
  const drawHazard = (hz) => {
    if (hz.phase === "warn") {
      // the filled disc reaches the outline exactly when the pulse goes off
      const p = clamp(1 - hz.timer / 1.1, 0, 1);
      ctx.save();
      ctx.globalAlpha = 0.07 + 0.1 * p;
      disc(hz.x, hz.y, hz.r, stripeFill());
      ctx.restore();
      disc(hz.x, hz.y, hz.r * p, rgba("coral", 0.09 + 0.07 * p));
      ring(hz.x, hz.y, hz.r * p, rgba("coral", 0.45), 1.4);
      ctx.save();
      ctx.setLineDash([12, 9]);
      ctx.lineDashOffset = -vt * 34;
      ring(hz.x, hz.y, hz.r, rgba("coral", 0.6 + 0.35 * p), 2.2);
      ctx.restore();
    } else if (hz.phase === "burst") {
      const p = clamp(1 - hz.timer / 0.4, 0, 1);
      const g = ctx.createRadialGradient(hz.x, hz.y, 0, hz.x, hz.y, hz.r);
      g.addColorStop(0, rgba("ivory", 0.3 * (1 - p)));
      g.addColorStop(0.45, rgba("coral", 0.42 * (1 - p * 0.6)));
      g.addColorStop(1, rgba("coral", 0.24 * (1 - p * 0.5)));
      disc(hz.x, hz.y, hz.r, g);
      ring(hz.x, hz.y, hz.r * (0.25 + 0.75 * easeOut(p)), rgba("ivory", 0.8 * (1 - p)), 9 * (1 - p) + 1);
      ring(hz.x, hz.y, hz.r, rgba("coral", 0.95), 2.4);
    } else {
      const p = 1 - clamp(hz.timer / 0.6, 0, 1);
      disc(hz.x, hz.y, hz.r, rgba("coral", 0.12 * (1 - p)));
      ring(hz.x, hz.y, hz.r * (1 + 0.08 * easeOut(p)), rgba("coral", 0.6 * (1 - p)), 2 * (1 - p) + 0.3);
    }
  };

  // clonal expansion: two daughter cells pulling apart
  const drawClonePending = (c) => {
    const p = clamp(1 - c.timer / 1.1, 0, 1);
    const gap = easeInOut(p) * 9;
    drawGlow(c.x, c.y, 30, "coral", 0.35 * p);
    [-1, 1].forEach((side) => {
      blobPath(c.x + side * gap, c.y, 10, () => 6 + 5 * p);
      paintMembrane(c.x + side * gap, c.y, 10, "ivory", 0.25 + 0.6 * p, 1.2);
    });
    ring(c.x, c.y, 24, rgba("coral", 0.75), 1.8, -Math.PI / 2, -Math.PI / 2 + TAU * p);
  };

  const drawNutrient = (n) => {
    const tone = n.big ? "gold" : "mint";
    const r = n.r * popIn(n.vis) * (1 + 0.12 * Math.sin(n.phase));
    drawGlow(n.x, n.y, r * 3.4, tone, 0.42);
    if (dist(player.x, player.y, n.x, n.y) < player.magnetR) {
      const a = Math.atan2(n.y - player.y, n.x - player.x);
      ctx.beginPath();
      ctx.moveTo(n.x, n.y);
      ctx.lineTo(n.x + Math.cos(a) * 16, n.y + Math.sin(a) * 16);
      ctx.strokeStyle = rgba(tone, 0.5);
      ctx.lineWidth = r;
      ctx.lineCap = "round";
      ctx.stroke();
      ctx.lineCap = "butt";
    }
    // hexagon: a glucose ring
    const hex = (x, y, rr) => {
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * TAU + n.phase * 0.22;
        if (i === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
        else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath();
    };
    hex(n.x, n.y, r * 1.12);
    ctx.fillStyle = rgba(tone, 0.92);
    ctx.fill();
    if (n.big) {
      hex(n.x, n.y, r * 1.8);
      ctx.strokeStyle = rgba(tone, 0.7);
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    disc(n.x - r * 0.25, n.y - r * 0.3, r * 0.24, rgba("ivory", 0.85));
  };

  /* ---- Transient effects ---- */
  const drawParticles = () => {
    ctx.lineCap = "round";
    particles.forEach((p) => {
      const k = clamp(p.life / p.maxLife, 0, 1);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.05, p.y - p.vy * 0.05);
      ctx.strokeStyle = rgba(p.tone, k);
      ctx.lineWidth = p.r * 1.7 * (0.35 + 0.65 * k);
      ctx.stroke();
    });
    ctx.lineCap = "butt";
  };
  const drawLinks = () => {
    fx.links.forEach((l) => {
      const p = 1 - clamp(l.life / l.maxLife, 0, 1);
      if (l.kind === "bridge") {
        // cytoplasmic bridge that thins out as the two cells separate
        ctx.beginPath();
        ctx.moveTo(l.a.x, l.a.y);
        ctx.lineTo(l.b.x, l.b.y);
        ctx.strokeStyle = rgba(l.tone, 0.45 * (1 - p));
        ctx.lineWidth = 16 * (1 - p) ** 1.6 + 0.5;
        ctx.lineCap = "round";
        ctx.stroke();
        ctx.lineCap = "butt";
        return;
      }
      const dx = l.b.x - l.a.x;
      const dy = l.b.y - l.a.y;
      const len = Math.hypot(dx, dy) || 1;
      const frame = Math.floor(vt * 24);
      ctx.beginPath();
      ctx.moveTo(l.a.x, l.a.y);
      for (let i = 1; i < 8; i += 1) {
        const off = Math.sin(i * 12.9 + frame * 7.3) * 9 * (1 - p * 0.5);
        ctx.lineTo(l.a.x + (dx * i) / 8 - (dy / len) * off, l.a.y + (dy * i) / 8 + (dx / len) * off);
      }
      ctx.lineTo(l.b.x, l.b.y);
      ctx.strokeStyle = rgba(l.tone, 0.3 * (1 - p));
      ctx.lineWidth = 7;
      ctx.stroke();
      ctx.strokeStyle = rgba("ivory", 0.95 * (1 - p));
      ctx.lineWidth = 1.6;
      ctx.stroke();
    });
  };
  const drawTransient = () => {
    fx.rings.forEach((o) => {
      const p = 1 - clamp(o.life / o.maxLife, 0, 1);
      ring(o.x, o.y, o.from + (o.to - o.from) * easeOut(p), rgba(o.tone, 0.9 * (1 - p)), o.width * (1 - p) + 0.4);
    });
    fx.ghosts.forEach((o) => drawRupture(o.x, o.y, o.r, o.tone, 1 - clamp(o.life / o.maxLife, 0, 1), o.spin, 7));
  };
  const drawTexts = () => {
    ctx.textAlign = "center";
    fx.texts.forEach((o) => {
      const p = 1 - clamp(o.life / o.maxLife, 0, 1);
      ctx.globalAlpha = clamp((1 - p) * 2, 0, 1);
      ctx.font = `700 ${o.size}px "Avenir Next", "PingFang SC", "Microsoft YaHei", sans-serif`;
      const y = o.y - 20 - easeOut(p) * 26;
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(7, 17, 15, 0.85)";
      ctx.strokeText(o.text, o.x, y);
      ctx.fillStyle = rgba(o.tone, 1);
      ctx.fillText(o.text, o.x, y);
    });
    ctx.globalAlpha = 1;
  };

  /* ---- Cinematics ---- */
  const drawCaption = (timer, duration, lines, y) => {
    const per = duration / lines.length;
    const index = Math.min(lines.length - 1, Math.floor(timer / per));
    const p = clamp((timer - index * per) / per, 0, 1);
    const fadeIn = clamp(p * 5, 0, 1);
    const fadeOut = index === lines.length - 1 ? 1 : clamp((1 - p) * 7, 0, 1);
    ctx.textAlign = "center";
    ctx.font = `600 ${W < 520 ? 14 : 17}px "Avenir Next", "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.fillStyle = rgba("ivory", 0.95 * Math.min(fadeIn, fadeOut));
    ctx.fillText(lines[index], W / 2, y + (1 - easeOut(fadeIn)) * 8, W - 32);
    lines.forEach((_line, i) => {
      const x = W / 2 + (i - (lines.length - 1) / 2) * 26;
      ctx.fillStyle = rgba("mint", 0.2);
      ctx.fillRect(x - 10, y + 20, 20, 2);
      ctx.fillStyle = rgba("mint", 0.95);
      ctx.fillRect(x - 10, y + 20, 20 * (i < index ? 1 : i === index ? p : 0), 2);
    });
    ctx.font = '500 11px "Avenir Next", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = rgba("ivory", 0.45);
    ctx.fillText(isTouchDevice ? STR.skipTouch : STR.skipKey, W / 2, H - 20);
  };
  // everything outside the circle goes dark, like looking down an eyepiece
  const drawIris = (r) => {
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.arc(W / 2, H / 2, Math.max(0, r), 0, TAU, true);
    ctx.fillStyle = "#07110f";
    ctx.fill();
  };
  const drawBoot = (timer, duration, lines) => {
    const p = clamp(timer / duration, 0, 1);
    const cx = W / 2;
    const cy = H / 2;
    const base = Math.min(W, H) * 0.24;
    const open = easeInOut(clamp((p - 0.78) / 0.22, 0, 1));
    const r = base * easeOut(clamp(p / 0.2, 0, 1)) + open * Math.hypot(W, H) * 0.55;
    drawBackground();
    // the lens settles from oversized to actual scale
    const focus = 1 + (1 - easeOut(clamp(p / 0.8, 0, 1))) * 2.4;
    drawPlayerCell(cx, cy, player.r * focus, "mint", clamp(p * 4, 0, 1));
    drawIris(r);
    if (open < 1) {
      ctx.save();
      ctx.globalAlpha = 1 - open;
      ring(cx, cy, r, rgba("ivory", 0.5), 1.4);
      for (let i = 0; i < 48; i += 1) {
        const a = (i / 48) * TAU + timer * 0.12;
        const len = i % 4 === 0 ? 9 : 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * (r + 5), cy + Math.sin(a) * (r + 5));
        ctx.lineTo(cx + Math.cos(a) * (r + 5 + len), cy + Math.sin(a) * (r + 5 + len));
        ctx.strokeStyle = rgba("ivory", 0.35);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ring(cx, cy, r + 20, rgba("mint", 0.95), 2, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(p / 0.78, 0, 1));
      drawCaption(timer, duration, lines, cy + base + 56);
      ctx.restore();
    }
  };
  const drawVessel = (timer, duration, lines) => {
    ensureTissue(); // paint the next organ on the first frame, not in the middle of the reveal
    const p = clamp(timer / duration, 0, 1);
    const cx = W / 2;
    const cy = H / 2;
    const drift = reducedMotion ? 0 : timer;
    ctx.fillStyle = "#150b0b";
    ctx.fillRect(0, 0, W, H);
    const half = Math.min(H * 0.3, 190);
    const wallAt = (x, side) => cy + side * (half + Math.sin(x * 0.008 + drift * 2.1 + side) * 16 + Math.sin(x * 0.021 + drift * 3.4) * 5);
    ctx.beginPath();
    for (let x = -16; x <= W + 16; x += 16) ctx.lineTo(x, wallAt(x, -1));
    for (let x = W + 16; x >= -16; x -= 16) ctx.lineTo(x, wallAt(x, 1));
    ctx.closePath();
    const lumen = ctx.createLinearGradient(0, cy - half, 0, cy + half);
    lumen.addColorStop(0, "#5a1f1c");
    lumen.addColorStop(0.5, "#2a1110");
    lumen.addColorStop(1, "#5a1f1c");
    ctx.fillStyle = lumen;
    ctx.fill();
    ctx.strokeStyle = rgba("coral", 0.6);
    ctx.lineWidth = 3;
    ctx.stroke();
    // red cells stream past at different depths
    for (let i = 0; i < 26; i += 1) {
      const depth = 0.45 + ((i * 37) % 60) / 100;
      const span = W + 160;
      const x = span - ((i * 131 + drift * 520 * depth) % span) - 80;
      const y = cy + Math.sin(i * 2.7 + drift * 0.9) * half * 0.78;
      const size = 17 * depth;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(i + drift * 1.4 * depth);
      ctx.beginPath();
      ctx.ellipse(0, 0, size, size * (0.5 + 0.4 * Math.abs(Math.sin(i + drift))), 0, 0, TAU);
      ctx.fillStyle = `rgba(214, 72, 60, ${0.28 + depth * 0.4})`;
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.45, size * 0.24, 0, 0, TAU);
      ctx.fillStyle = "rgba(90, 24, 20, 0.6)";
      ctx.fill();
      ctx.restore();
    }
    fx.speed = 1;
    drawPlayerCell(cx + Math.sin(drift * 1.7) * 10, cy + Math.sin(drift * 2.6) * 9, player.r * 1.7, "mint");
    // the new organ opens up around the cell
    const open = easeInOut(clamp((p - 0.74) / 0.26, 0, 1));
    if (open > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, open * Math.hypot(W, H) * 0.55, 0, TAU);
      ctx.clip();
      drawBackground();
      drawPlayerCell(cx, cy, player.r * (1.7 - 0.7 * open), "mint");
      ctx.restore();
      ring(cx, cy, open * Math.hypot(W, H) * 0.55, rgba(STAGE_MOTE_TONE[state.stage], 0.9 * (1 - open)), 3);
    }
    ctx.save();
    ctx.globalAlpha = 1 - open * 0.6;
    ctx.fillStyle = "rgba(7, 17, 15, 0.94)";
    const bar = Math.max(56, H * 0.13);
    ctx.fillRect(0, 0, W, bar * (1 - open));
    ctx.fillRect(0, H - bar * (1 - open), W, bar);
    ctx.restore();
    if (open < 0.95) drawCaption(timer, duration, lines, Math.min(H - 74, cy + half + 44));
  };

  const drawScene = () => {
    drawBackground();
    auras.forEach(drawAura);
    hazards.forEach(drawHazard);
    traps.forEach(drawTrap);
    state.pendingClones.forEach(drawClonePending);
    beacons.forEach(drawBeacon);
    nutrients.forEach(drawNutrient);
    drawLinks();
    decoys.forEach(drawDecoy);
    enemies.forEach(drawEnemy);
    drawPlayer();
    strikes.forEach(drawStrike);
    drawTransient();
    drawParticles();
    drawTexts();
  };

  const render = () => {
    ctx.save();
    if (state.phase === "boot") {
      drawBoot(state.bootTimer, bootDuration(), state.mode === "story" ? STR.storyBootLines : STR.bootLines);
    } else if (state.phase === "transition") {
      const set = state.mode === "story" ? STR.storyTransitionLines : STR.transitionLines;
      drawVessel(state.transitionTimer, transitionDuration(), set[state.transitionTarget]);
    } else {
      if (state.shake > 0 && settings.shake && !reducedMotion) {
        // two out-of-phase sines read as a jolt instead of per-frame static
        ctx.translate(Math.sin(vt * 71) * state.shake * 0.8, Math.sin(vt * 89 + 1.3) * state.shake * 0.8);
      }
      drawScene();
    }
    ctx.restore();
    if (fx.flash > 0.01) {
      ctx.fillStyle = rgba(fx.flashTone, fx.flash * (reducedMotion ? 0.12 : 0.3));
      ctx.fillRect(0, 0, W, H);
    }
  };

  /* ---- Codex portraits: the same drawing code as the arena ---- */
  const PORTRAITS = [
    () => drawEnemy({ type: "t", x: 0, y: 0, r: 17, wobble: 0.6, heading: 0.5, buffTimer: 0 }),
    () => drawEnemy({ type: "nk", x: 0, y: 0, r: 15, wobble: 0.4, dashState: "idle" }),
    () => drawEnemy({ type: "mac", x: 0, y: 0, r: 23, wobble: 1.2, heading: 0.3, engulf: 0.2, presentTimer: 0 }),
    () => drawHazard({ x: 0, y: 0, r: 29, phase: "warn", timer: 0.5 }),
    () => drawBeacon({ x: 0, y: 0, r: 15, life: 9, pulseTimer: 1 }),
    () => { ctx.scale(0.3, 0.3); drawStrike({ x: 0, y: 0, phase: "track", timer: 0.2 }); },
    () => { ctx.scale(0.42, 0.42); drawAura({ kind: "caf", x: 0, y: 0, r: 70, life: 9 }); },
    () => { ctx.scale(0.2, 0.2); drawAura({ kind: "net", x: 0, y: 0, r: 150, life: 9 }); }
  ];
  const paintPortraits = () => {
    codexPanel.querySelectorAll("[data-portrait]").forEach((el) => {
      const arena = ctx;
      ctx = el.getContext("2d");
      if (ctx) {
        ctx.setTransform(2, 0, 0, 2, 0, 0);
        ctx.clearRect(0, 0, 72, 72);
        ctx.translate(36, 36);
        PORTRAITS[Number(el.dataset.portrait)]();
      }
      ctx = arena;
    });
  };

  /* ---------------------------------------------------------------- */
  /* HUD sync                                                           */
  /* ---------------------------------------------------------------- */
  const hpBlock = hud.querySelector("[data-hp]");
  const hpFill = hud.querySelector("[data-hp-fill]");
  const hpGhost = hud.querySelector("[data-hp-ghost]");
  const hpNum = hud.querySelector("[data-hp-num]");
  const shieldEl = hud.querySelector("[data-shield]");
  const xpFill = hud.querySelector("[data-xp-fill]");
  const levelEl = hud.querySelector("[data-level]");
  const timerEl = hud.querySelector("[data-timer]");
  const actsEl = hud.querySelector("[data-acts]");
  const bestEl = hud.querySelector("[data-best]");
  const milestoneEl = hud.querySelector("[data-milestone]");
  const eventEl = hud.querySelector("[data-event]");
  const vignetteEl = hud.querySelector("[data-vignette]");

  const abilityButtons = {};
  ABILITY_ORDER.forEach((kind) => {
    const btn = hud.querySelector(`[data-ability-btn="${kind}"]`);
    btn.addEventListener("click", () => { abilityTapped[kind] = true; audio.sfx.uiClick(); });
    abilityButtons[kind] = { btn, ring: btn.querySelector("[data-ability-ring]"), wait: btn.querySelector("[data-ability-wait]"), ready: null };
  });

  // restart a one-shot CSS animation
  const replay = (el, name) => {
    el.classList.remove(name);
    void el.offsetWidth;
    el.classList.add(name);
  };
  const setText = (el, text) => { if (el.textContent !== text) el.textContent = text; };

  let actFills = [];
  let actMode = "";
  const renderActs = () => {
    const organs = state.mode === "rush" ? [1] : [1, 2, 3];
    actsEl.innerHTML = organs.map((n) => `<span class="hud-act" data-act="${n}"><i></i><b>${STR.organNames[n]}</b></span>`).join("");
    actFills = [...actsEl.querySelectorAll(".hud-act")].map((el, i) => ({ el, bar: el.querySelector("i"), organ: organs[i] }));
    actMode = state.mode;
  };

  let shownHp = 100;
  let shownLevel = 1;
  const syncHud = () => {
    const hpRatio = clamp(player.hp / player.maxHp, 0, 1);
    hpFill.style.transform = `scaleX(${hpRatio})`;
    hpGhost.style.transform = `scaleX(${hpRatio})`;
    setText(hpNum, `${Math.ceil(player.hp)} / ${player.maxHp}`);
    if (player.hp < shownHp - 1) replay(hpBlock, "is-hit");
    shownHp = player.hp;
    hpBlock.dataset.level = hpRatio < 0.3 ? "low" : hpRatio < 0.6 ? "mid" : "ok";
    const shieldKey = `${player.shield}/${player.shieldMax}`;
    if (shieldEl.dataset.key !== shieldKey) {
      shieldEl.dataset.key = shieldKey;
      shieldEl.innerHTML = Array.from({ length: player.shieldMax }, (_v, i) => `<i class="${i < player.shield ? "is-on" : ""}"></i>`).join("");
    }

    xpFill.style.transform = `scaleX(${clamp(player.xp / player.xpToNext, 0, 1)})`;
    setText(levelEl, `${STR.level} ${player.level}`);
    if (player.level > shownLevel) replay(levelEl, "is-up");
    shownLevel = player.level;
    setText(timerEl, fmtTime(state.t));
    if (actMode !== state.mode) renderActs();
    const actLength = state.mode === "rush" ? RUSH_LIMIT : STAGE_DURATION;
    actFills.forEach((act, i) => {
      act.bar.style.transform = `scaleX(${clamp(state.t / actLength - i, 0, 1)})`;
      act.el.classList.toggle("is-current", act.organ === state.stage);
    });
    setText(bestEl, state.mode === "rush"
      ? (best.rush.cleared ? `${STR.statBest} ${fmtTime(best.rush.bestTime)}` : "")
      : (best.survival.time > 0 ? `${STR.statBest} ${fmtTime(best.survival.time)}` : ""));

    ABILITY_ORDER.forEach((kind) => {
      const ab = player.abilities[kind];
      const slot = abilityButtons[kind];
      slot.btn.classList.toggle("is-locked", !ab);
      if (slot.btn.disabled === !!ab) slot.btn.disabled = !ab;
      const ready = !!ab && ab.timer <= 0;
      slot.ring.style.strokeDashoffset = String(ab ? 100 * clamp(ab.timer / ab.cooldown, 0, 1) : 100);
      setText(slot.wait, ab && !ready ? String(Math.ceil(ab.timer)) : "");
      slot.btn.classList.toggle("is-ready", ready);
      if (ready && slot.ready === false) replay(slot.btn, "is-recharged");
      slot.ready = ab ? ready : null;
    });

    // the text stays in place while a toast fades out, so the pill never collapses mid-animation
    if (state.milestoneTimer > 0) setText(milestoneEl, state.milestoneText);
    milestoneEl.classList.toggle("is-visible", state.milestoneTimer > 0);
    if (state.eventTimer > 0) {
      setText(eventEl, state.eventText);
      eventEl.dataset.tone = state.eventTone;
    }
    eventEl.classList.toggle("is-visible", state.eventTimer > 0);
    const lowHp = hpRatio < 0.3 && state.phase !== "idle";
    vignetteEl.classList.toggle("is-visible", state.stormActive || lowHp);
    vignetteEl.classList.toggle("is-critical", lowHp && !state.stormActive);
    if (!statsPanel.hidden) renderStatsPanel();
  };

  /* ---------------------------------------------------------------- */
  /* Loop                                                               */
  /* ---------------------------------------------------------------- */
  let last = 0;
  let raf = 0;
  const loop = (time) => {
    const dt = Math.min(0.05, Math.max(0, (time - last) / 1000 || 0));
    last = time;
    // reading the codex or changing settings mid-run holds the game
    const reading = !settingsPanel.hidden || !codexPanel.hidden;
    if (!reading) {
      if (state.phase === "running") update(dt);
      else if (state.phase === "boot") updateBoot(dt);
      else if (state.phase === "transition") updateTransition(dt);
      else if (state.phase === "dying") updateDying(dt);
    }
    // the player bursts in slow motion
    if (state.phase !== "paused" && !(reading && state.phase === "running")) updateFx(state.phase === "dying" ? dt * 0.55 : dt);
    render();
    syncHud();
    raf = window.requestAnimationFrame(loop);
  };

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state.phase === "running") togglePause();
  });
  window.addEventListener("blur", () => { keys.clear(); });

  resize();
  player.x = W / 2;
  player.y = H / 2;
  renderOverlay();
  setStatus();
  if ("ResizeObserver" in window) new ResizeObserver(resize).observe(stage);
  raf = window.requestAnimationFrame(loop);
  window.addEventListener("beforeunload", () => window.cancelAnimationFrame(raf));
})();
