export type Template = { readonly name: string; readonly abc: string }

export const BLANK = 'X:1\nT:\nC:\nM:4/4\nL:1/8\nQ:1/4=100\nK:C\n|]'

// すべて著作権の切れた曲
export const TEMPLATES: readonly Template[] = [
  {
    name: 'きらきら星',
    abc: 'X:1\nT:きらきら星\nC:フランス民謡\nM:4/4\nL:1/8\nQ:1/4=96\nK:C\n"C"C2C2G2G2|"F"A2A2"C"G4|"F"F2F2"C"E2E2|"G"D2D2"C"C4|\n"C"G2G2"F"F2F2|"C"E2E2"G"D4|"C"G2G2"F"F2F2|"C"E2E2"G"D4|\n"C"C2C2G2G2|"F"A2A2"C"G4|"F"F2F2"C"E2E2|"G"D2D2"C"C4|]',
  },
  {
    name: '歓喜の歌',
    abc: 'X:1\nT:歓喜の歌\nC:L. v. ベートーヴェン\nM:4/4\nL:1/8\nQ:1/4=110\nK:D\n"D"F2F2G2A2|"A"A2G2F2E2|"D"D2D2E2F2|"A"F3E E4|\n"D"F2F2G2A2|"A"A2G2F2E2|"D"D2D2E2F2|"A"E3D "D"D4|]',
  },
  {
    name: 'ふるさと',
    abc: 'X:1\nT:ふるさと\nC:岡野貞一\nM:3/4\nL:1/8\nQ:1/4=80\nK:F\n"F"F2F2F2|"C"G3A G2|"F"A2A2"Bb"_B2|"F"A6|\n"C"G2A2F2|"Dm"F3E F2|"C"G2G2E2|"F"F6|]',
  },
  {
    name: 'かえるの合唱',
    abc: 'X:1\nT:かえるの合唱\nC:ドイツ民謡\nM:4/4\nL:1/8\nQ:1/4=104\nK:C\nC2D2E2F2|E2D2C4|E2F2G2A2|G2F2E4|\nC4C4|C4C4|CCDD EEFF|E2D2C4|]',
  },
]
