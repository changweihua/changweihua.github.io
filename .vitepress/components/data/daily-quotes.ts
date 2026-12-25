export interface DailyQuote {
  /** 短句正文，按字标注拼音 */
  text: string
  /** 出处 */
  from: string
}

/**
 * 每日一句文案池。
 * 今日CMONO卡按日期哈希取一条，同一天内容稳定。
 * 新句子直接往数组里追加即可。
 */
export const dailyQuotes: DailyQuote[] = [
  { text: '笃行致远', from: '年度关键词' },
  { text: '日拱一卒', from: '古语' },
  { text: '功不唐捐', from: '古语' },
  { text: '但行好事，莫问前程', from: '增广贤文' },
  { text: '行到水穷处，坐看云起时', from: '王维' },
  { text: '长风破浪会有时', from: '李白' },
  { text: '一蓑烟雨任平生', from: '苏轼' },
  { text: '也无风雨也无晴', from: '苏轼' },
  { text: '人间有味是清欢', from: '苏轼' },
  { text: '此心安处是吾乡', from: '苏轼' },
  { text: '腹有诗书气自华', from: '苏轼' },
  { text: '门前流水尚能西', from: '苏轼' },
  { text: '晴空一鹤排云上', from: '刘禹锡' },
  { text: '吹尽狂沙始到金', from: '刘禹锡' },
  { text: '直挂云帆济沧海', from: '李白' },
  { text: '天生我材必有用', from: '李白' },
  { text: '轻舟已过万重山', from: '李白' },
  { text: '润物细无声', from: '杜甫' },
  { text: '星垂平野阔', from: '杜甫' },
  { text: '海日生残夜', from: '王湾' },
  { text: '道阻且长，行则将至', from: '荀子' },
  { text: '不积跬步，无以至千里', from: '荀子' },
  { text: '知行合一', from: '王阳明' },
  { text: '此心光明，亦复何言', from: '王阳明' },
  { text: '格物致知', from: '礼记' },
  { text: '博观而约取', from: '苏轼' },
  { text: '厚积而薄发', from: '苏轼' },
  { text: '代码如诗，架构如画', from: 'CMONO' },
  { text: '知识汪洋，只此一瓢', from: 'CMONO' }
]
