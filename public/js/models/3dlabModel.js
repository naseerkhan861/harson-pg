"use strict";
window.Harson3DLabModel = (() => {
  const categories = ['全部', '休闲鞋', '运动鞋', '正装鞋', '拖鞋', '靴子'];
  const products = [
    {
      id: 'via',
      name: 'VIA 01',
      desc: '乐福 · 运动晶格底',
      category: '休闲鞋',
      route: '组合鞋',
      price: 699,
      asset: 'loaf-0.webp',
      interactive: true,
      tags: '通勤 正装 城市 步行 皮面 日常'
    },
    {
      id: 'aero',
      name: 'AERO 01',
      desc: '流体运动 · 一体打印',
      category: '运动鞋',
      route: '全 3D 打印',
      price: 599,
      asset: 'catalog-1.webp',
      color: '#f0e9dd',
      tags: '运动 透气 轻量 跑步'
    },
    {
      id: 'form',
      name: 'FORMA 01',
      desc: '德比鞋面 × 运动底',
      category: '正装鞋',
      route: '组合鞋',
      price: 749,
      asset: 'derby-0.webp',
      preset: { model: 'via', upper: 'derby', sole: 'flex' },
      color: '#79503c',
      tags: '商务 通勤 正装 皮鞋 组合'
    },
    {
      id: 'stride',
      name: 'STRIDE 01',
      desc: '日常运动 · 结构支撑',
      category: '运动鞋',
      route: '组合鞋',
      price: 629,
      asset: 'catalog-3.webp',
      color: '#34383a',
      tags: '运动 步行 通勤 轻量'
    },
    {
      id: 'drift',
      name: 'DRIFT 01',
      desc: '随行便鞋 · 一体打印',
      category: '拖鞋',
      route: '全 3D 打印',
      price: 429,
      asset: 'catalog-4.webp',
      color: '#c4b8a1',
      tags: '旅行 拖鞋 休闲'
    },
    {
      id: 'ridge',
      name: 'RIDGE 01',
      desc: '城市靴履 · 皮面',
      category: '靴子',
      route: '组合鞋',
      price: 899,
      asset: 'catalog-5.webp',
      color: '#252525',
      tags: '户外 靴子 城市'
    },
    {
      id: 'neo',
      name: 'NEO 01',
      desc: '打印主体 · 晶格与鞋舌可选',
      category: '运动鞋',
      route: '全 3D 打印',
      price: 599,
      asset: 'neo-web-accent-6.webp',
      interactive: true,
      preset: { model: 'neo', tongue: 'textile', tongueColor: 'red', laceColor: 'red' },
      tags: '运动 晶格 质感 透气 轻量 跑步'
    },
    {
      id: 'lith',
      name: 'LITH 01',
      desc: '流动造型 · 一体打印',
      category: '休闲鞋',
      route: '全 3D 打印',
      price: 669,
      asset: 'catalog2-1.webp',
      color: '#b5a9da',
      tags: '休闲 运动 设计'
    },
    {
      id: 'terra',
      name: 'TERRA 01',
      desc: '德训底 · 皮面复合',
      category: '正装鞋',
      route: '组合鞋',
      price: 749,
      asset: 'catalog2-2.webp',
      color: '#787b56',
      tags: '正装 商务 通勤 德训 皮鞋'
    },
    {
      id: 'flux',
      name: 'FLUX 01',
      desc: '开放结构 · 一体打印',
      category: '拖鞋',
      route: '全 3D 打印',
      price: 429,
      asset: 'catalog2-3.webp',
      color: '#bd5946',
      tags: '拖鞋 休闲 夏季'
    },
    {
      id: 'mesa',
      name: 'MESA 01',
      desc: '针织运动面 × 西部靴底',
      category: '休闲鞋',
      route: '组合鞋',
      price: 829,
      asset: 'knit-3.webp',
      preset: { model: 'via', upper: 'knit', sole: 'west' },
      color: '#a9abb0',
      tags: '运动 西部靴 牛仔靴 休闲 组合'
    },
    {
      id: 'orbit',
      name: 'ORBIT 01',
      desc: '户外雕塑 · 一体打印',
      category: '靴子',
      route: '全 3D 打印',
      price: 829,
      asset: 'catalog2-5.webp',
      color: '#c3ae91',
      tags: '户外 靴子 徒步'
    }
  ];
  const featuredIds = ['via', 'neo', 'mesa', 'form', 'lith'];
  const uppers = {
    black: {
      name: 'APRON / 01',
      desc: '乐福鞋面 · 曜石黑',
      label: '乐福 · 黑皮',
      color: '#232323',
      asset: 'part-0.webp',
      sheet: 'loaf',
      extra: 0,
      metrics: [0, 0, 0, 0, 0, -1]
    },
    derby: {
      name: 'LACE / 01',
      desc: '德比鞋面 · 棕皮',
      label: '德比 · 棕皮',
      color: '#79503c',
      asset: 'part-1.webp',
      sheet: 'derby',
      extra: 50,
      metrics: [0, 1, -1, 0, -1, -1]
    },
    knit: {
      name: 'KNIT / 01',
      desc: '运动鞋面 · 灰针织',
      label: '运动 · 针织',
      color: '#a9abb0',
      asset: 'part-2.webp',
      sheet: 'knit',
      extra: 30,
      metrics: [0, 0, 1, 0, 1, 3]
    },
    wine: {
      name: 'APRON / 02',
      desc: '乐福鞋面 · 酒红棕',
      label: '乐福 · 酒红',
      color: '#672c32',
      asset: 'part-3.webp',
      sheet: 'wine',
      extra: 40,
      metrics: [0, 0, 0, 0, 0, -1]
    }
  };
  const soles = {
    flex: {
      name: 'FLEX / 01',
      desc: '城市缓震 · 晶格结构',
      label: '运动缓震',
      asset: 'part-4.webp',
      index: 0,
      extra: 0,
      lead: '7–10 天',
      metrics: [8, 8, 7, 6, 6, 5]
    },
    terrace: {
      name: 'TERRACE / 01',
      desc: '德训风格 · 低轮廓',
      label: '德训平底',
      asset: 'part-5.webp',
      index: 1,
      extra: 30,
      lead: '8–11 天',
      metrics: [6, 6, 9, 7, 7, 5]
    },
    trail: {
      name: 'TRAIL / 01',
      desc: '户外风格 · 深纹路',
      label: '户外齿底',
      asset: 'part-6.webp',
      index: 2,
      extra: 70,
      lead: '9–12 天',
      metrics: [7, 9, 5, 9, 6, 5]
    },
    west: {
      name: 'WEST / 01',
      desc: '西部靴底 · 低古巴跟',
      label: '西部靴底',
      asset: 'part-7.webp',
      index: 3,
      extra: 100,
      lead: '10–14 天',
      metrics: [5, 7, 6, 6, 5, 5]
    }
  };
  const lattices = {
    web: {
      name: 'WEB',
      label: '有机晶格',
      desc: '开放式不规则晶格',
      extra: 0,
      metrics: [8, 7, 8, 6, 8, 9]
    },
    cell: {
      name: 'CELL',
      label: '六边形晶格',
      desc: '规则蜂窝结构',
      extra: 30,
      metrics: [7, 9, 7, 6, 6, 7]
    },
    flow: {
      name: 'FLOW',
      label: '流线晶格',
      desc: '方向性流线开孔',
      extra: 50,
      metrics: [7, 7, 8, 6, 9, 8]
    }
  };
  const finishes = {
    matte: {
      name: 'MATTE',
      label: '雾白哑光',
      desc: '细腻消光聚合物外观',
      color: '#e4ddcb',
      index: 0,
      extra: 0
    },
    stone: {
      name: 'STONE',
      label: '矿岩灰',
      desc: '水泥感粗糙表面效果',
      color: '#b1aaa0',
      index: 1,
      extra: 20
    },
    satin: {
      name: 'SATIN',
      label: '钛黑缎光',
      desc: '石墨色微光泽外观',
      color: '#353638',
      index: 2,
      extra: 30
    }
  };
  const tongues = {
    integral: {
      name: 'PRINT',
      label: '一体打印',
      desc: '与打印主体相同材质',
      index: 0,
      extra: 0,
      metrics: [0, 0, 0, 0, 0, 0]
    },
    textile: {
      name: 'TEXTILE',
      label: '织物鞋舌',
      desc: '独立装配的织物鞋舌与鞋带',
      index: 3,
      extra: 35,
      metrics: [0, 0, 0, 0, 1, -1]
    }
  };
  const tongueColors = { black: { label: '曜石黑', color: '#242428' }, red: { label: '信号红', color: '#b62132' } };
  const laceColors = { neutral: { label: '主体同色' }, red: { label: '信号红', color: '#b62132' } };
  const metricLabels = ['缓震', '支撑', '轻量', '抓地', '柔韧', '透气'];
  const sizes = {
    EU: [38, 39, 40, 41, 42, 43, 44], UK: [5, 6, 6.5, 7.5, 8, 9, 10], US: [6, 7, 7.5, 8.5, 9, 10, 11], CN: [240, 245, 250, 255, 260, 265, 270]
  };
  const defaultFor = (model = 'via') => ({
    model,
    upper: 'black',
    sole: 'flex',
    lattice: 'web',
    finish: 'matte',
    tongue: 'integral',
    tongueColor: 'black',
    laceColor: 'neutral',
    fit: 'standard',
    sizeSys: 'EU',
    sizeIndex: 3,
    profile: 'sample'
  });
  function normalize(s) {
    const result = defaultFor(s?.model === 'neo' ? 'neo' : 'via');
    const fields = {
      upper: uppers,
      sole: soles,
      lattice: lattices,
      finish: finishes,
      tongue: tongues,
      tongueColor: tongueColors,
      laceColor: laceColors,
      sizeSys: sizes
    };
    for (const [key, values] of Object.entries(fields)) {
      if (Object.hasOwn(values, s?.[key]))
        result[key] = s[key];
    }
    if (s?.fit === 'personal')
      result.fit = 'personal';
    if (Number.isInteger(s?.sizeIndex) && s.sizeIndex >= 0 && s.sizeIndex < sizes[result.sizeSys].length)
      result.sizeIndex = s.sizeIndex;
    return result;
  }
  const modelName = s => s?.model === 'neo' ? 'NEO 01' : 'VIA 01';
  return Object.freeze({
    categories,
    products,
    featuredIds,
    uppers,
    soles,
    lattices,
    finishes,
    tongues,
    tongueColors,
    laceColors,
    metricLabels,
    sizes,
    defaultFor,
    normalize,
    modelName
  });
})();
