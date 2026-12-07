const F = 'Noto Sans SC'

const T = defineVars('Theme', {
  Page: '#FFFFFF',
  Surface: '#F7F7FA',
  Ink: '#14141B',
  Ink2: '#5F5F6D',
  Ink3: '#6C6C77',
  Line: '#ECECF2',
  Primary: '#FF3D68',
  PrimarySoft: '#FFEDF1',
  Accent: '#6C4CF1',
  AccentSoft: '#F2EEFF',
  Gold: '#FFB020',
  Success: '#12B76A',
  RadiusCard: 22,
  RadiusButton: 27,
  RadiusChip: 14,
  SpaceUnit: 4
}, { mode: 'Light' })

const dark = defineMode(T, 'Dark', {
  Page: '#101014',
  Surface: '#1A1A21',
  Ink: '#F5F5F7',
  Ink2: '#A5A5B4',
  Ink3: '#9A9AAB',
  Line: '#2A2A34',
  PrimarySoft: '#3A1E27',
  AccentSoft: '#241E3D'
})

const colors = [
  ['Page', T.Page, '#FFFFFF'],
  ['Surface', T.Surface, '#F7F7FA'],
  ['Ink', T.Ink, '#14141B'],
  ['Ink2', T.Ink2, '#5F5F6D'],
  ['Ink3', T.Ink3, '#6C6C77'],
  ['Line', T.Line, '#ECECF2'],
  ['Primary', T.Primary, '#FF3D68'],
  ['PrimarySoft', T.PrimarySoft, '#FFEDF1'],
  ['Accent', T.Accent, '#6C4CF1'],
  ['AccentSoft', T.AccentSoft, '#F2EEFF'],
  ['Gold', T.Gold, '#FFB020'],
  ['Success', T.Success, '#12B76A']
]

const Swatch = ({ label, fill, hex }) => (
  <Frame w={96} flex="col" gap={6}>
    <Frame w={96} h={56} rounded={12} bg={fill} stroke={T.Line} strokeWidth={1} />
    <Text font={F} size={10} weight={600} color={T.Ink}>{label}</Text>
    <Text font={F} size={9} color={T.Ink3}>{hex}</Text>
  </Frame>
)

const RadiusChip = ({ label, r }) => (
  <Frame flex="col" gap={6} items="start">
    <Frame w={56} h={56} rounded={r} bg={T.PrimarySoft} stroke={T.Primary} strokeWidth={1} />
    <Text font={F} size={10} color={T.Ink2}>{label}</Text>
  </Frame>
)

return (
<Frame name="00 设计令牌" x={0} y={2860} w={900} h={470} flex="col" gap={22} p={32} bg={T.Page}>
  <Frame w="fill" flex="row" justify="between" items="end">
    <Frame flex="col" gap={6}>
      <Text font={F} size={20} weight={700} color={T.Ink}>设计令牌 · Design Tokens</Text>
      <Text font={F} size={12} color={T.Ink3}>Theme 集合，Light / Dark 双模式；导出为 Tailwind v4 @theme 变量</Text>
    </Frame>
    <Frame px={12} py={7} rounded={12} bg={T.AccentSoft}>
      <Text font={F} size={11} weight={600} color={T.Accent}>12 colors · 4 radius · 1 spacing</Text>
    </Frame>
  </Frame>

  <Frame name="Colors" w="fill" flex="row" wrap={true} columnGap={14} rowGap={16}>
    {colors.map(([label, fill, hex]) => <Swatch label={label} fill={fill} hex={hex} />)}
  </Frame>

  <Frame name="Scale" w="fill" flex="row" gap={40} items="start">
    <Frame flex="col" gap={10}>
      <Text font={F} size={11} weight={600} color={T.Ink3} letterSpacing={1}>圆角</Text>
      <Frame flex="row" gap={16}>
        <RadiusChip label="14 chip" r={T.RadiusChip} />
        <RadiusChip label="22 card" r={T.RadiusCard} />
        <RadiusChip label="27 button" r={T.RadiusButton} />
        <RadiusChip label="46 avatar" r={46} />
      </Frame>
    </Frame>

    <Frame flex="col" gap={8}>
      <Text font={F} size={11} weight={600} color={T.Ink3} letterSpacing={1}>字阶</Text>
      <Frame flex="row" gap={18} items="end">
        <Text font={F} size={27} weight={700} color={T.Ink}>标题 27</Text>
        <Text font={F} size={20} weight={700} color={T.Ink}>页面标题 20</Text>
        <Text font={F} size={15} weight={600} color={T.Ink}>正文 15</Text>
        <Text font={F} size={12} color={T.Ink2}>说明 12</Text>
        <Text font={F} size={10} color={T.Ink3}>辅助 10</Text>
      </Frame>
    </Frame>
  </Frame>

  <Frame name="Dark preview" mode={dark} w="fill" flex="row" gap={16} items="center" p={18} rounded={T.RadiusCard} bg={T.Page} stroke={T.Line} strokeWidth={1}>
    <Frame w={44} h={44} rounded={22} bg={T.Primary} items="center" justify="center">
      <Icon name="lucide:heart" size={20} color={T.Page} />
    </Frame>
    <Frame flex="col" gap={4} grow={1}>
      <Text font={F} size={14} weight={600} color={T.Ink}>Dark mode</Text>
      <Text font={F} size={11} color={T.Ink3}>同一个图层结构，切换到 Theme/Dark 即得深色皮肤</Text>
    </Frame>
    <Frame px={16} py={10} rounded={T.RadiusButton} bg={T.Primary}>
      <Text font={F} size={12} weight={600} color="#FFFFFF">按钮 27</Text>
    </Frame>
    <Frame px={14} py={9} rounded={T.RadiusChip} bg={T.AccentSoft}>
      <Text font={F} size={11} weight={600} color="#4B32C3">chip 14</Text>
    </Frame>
  </Frame>
</Frame>
)
