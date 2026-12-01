import { describe, expect, it } from 'vitest'
import { getHeader, setHeader } from './header'
import { abcPitch, deleteBefore, defaultCaret, midiToStep, noteLength, stepToMidi } from './notes'
import { diatonicChords } from './chords'
import { addLeftHand, listVoices, voiceAt, voiceCaret } from './voices'
import { getLyrics, setLyrics, splitKana } from './lyrics'

const TUNE = 'X:1\nT:テスト\nM:4/4\nL:1/8\nK:C\nC2D2E2F2|G8|]'

describe('header', () => {
  it('reads a header field', () => {
    expect(getHeader(TUNE, 'T')).toBe('テスト')
    expect(getHeader(TUNE, 'Q')).toBe('')
  })
  it('replaces an existing field', () => {
    expect(getHeader(setHeader(TUNE, 'T', '新しい曲'), 'T')).toBe('新しい曲')
  })
  it('inserts a missing field before K:', () => {
    const next = setHeader(TUNE, 'Q', '1/4=120')
    expect(next).toContain('Q:1/4=120\nK:C')
  })
  it('does not treat $ in values as replacement patterns', () => {
    expect(getHeader(setHeader(TUNE, 'T', 'a$&b'), 'T')).toBe('a$&b')
  })
})

describe('notes', () => {
  it('converts diatonic steps to ABC pitches', () => {
    expect(abcPitch(0)).toBe('C')
    expect(abcPitch(7)).toBe('c')
    expect(abcPitch(14)).toBe("c'")
    expect(abcPitch(-7)).toBe('C,')
    expect(abcPitch(3, '^')).toBe('^F')
  })
  it('computes note lengths for L:1/8', () => {
    expect(noteLength('2', false)).toBe('2')
    expect(noteLength('1', false)).toBe('')
    expect(noteLength('2', true)).toBe('3')
    expect(noteLength('1', true)).toBe('3/2')
  })
  it('maps steps and MIDI numbers both ways', () => {
    expect(stepToMidi(0)).toBe(60)
    expect(stepToMidi(7, '^')).toBe(73)
    expect(midiToStep(60)).toEqual({ step: 0, acc: '' })
    expect(midiToStep(70)).toEqual({ step: 6, acc: '_' })
    expect(midiToStep(48)).toEqual({ step: -7, acc: '' })
  })
  it('deletes the token before the caret', () => {
    const text = 'K:C\nC2^D2|'
    expect(deleteBefore(text, text.length)).toEqual({ text: 'K:C\nC2^D2', pos: 9 })
    expect(deleteBefore('K:C\nC2^D2', 9)).toEqual({ text: 'K:C\nC2', pos: 6 })
    expect(deleteBefore('K:C\n"G"C2', 9)).toEqual({ text: 'K:C\n', pos: 4 })
  })
  it('places the default caret before the final bar', () => {
    expect(defaultCaret(TUNE)).toBe(TUNE.length - 2)
  })
})

describe('chords', () => {
  it('lists diatonic chords for major and minor keys', () => {
    expect(diatonicChords('G').map((c) => c.name)).toEqual(['G', 'Am', 'Bm', 'C', 'D', 'Em', 'D7'])
    expect(diatonicChords('Am')[0]).toEqual({ roman: 'i', name: 'Am' })
    expect(diatonicChords('unknown')[0].name).toBe('C')
  })
})

describe('voices', () => {
  it('adds a bass voice with whole-bar rests', () => {
    const next = addLeftHand(TUNE)
    expect(listVoices(next)).toEqual(['1', '2'])
    expect(next).toContain('%%staves {1 2}')
    expect(next).toContain('V:2 clef=bass\nz8|z8|]')
  })
  it('mirrors the melody line breaks so systems stay aligned', () => {
    const multi = 'X:1\nM:3/4\nL:1/8\nK:F\nF2F2F2|G6|\nw:ふ る さ\nA6|]'
    expect(addLeftHand(multi)).toContain('V:2 clef=bass\nz6|z6|\nz6|]')
  })
  it('is idempotent', () => {
    const once = addLeftHand(TUNE)
    expect(addLeftHand(once)).toBe(once)
  })
  it('puts the caret at the end of a voice, before its final bar', () => {
    const two = addLeftHand(TUNE)
    const pos = voiceCaret(two, '1')
    expect(two.slice(pos, pos + 2)).toBe('|]')
    expect(two.slice(0, pos).endsWith('G8')).toBe(true)
  })
  it('keeps the caret out of lyric lines', () => {
    const withLyrics = setLyrics(addLeftHand(TUNE), 'どれみ')
    const pos = voiceCaret(withLyrics, '1')
    expect(withLyrics.slice(pos, pos + 2)).toBe('|]')
    expect(voiceAt(withLyrics, pos)).toBe('1')
    expect(voiceAt(withLyrics, voiceCaret(withLyrics, '2'))).toBe('2')
    expect(voiceAt(TUNE, 5)).toBeNull()
  })
})

describe('lyrics', () => {
  it('splits kana into morae, keeping small kana attached', () => {
    expect(splitKana('きらきらひかる')).toBe('き ら き ら ひ か る')
    expect(splitKana('しゃぼんだま')).toBe('しゃ ぼ ん だ ま')
    expect(splitKana('twin kle  twin')).toBe('twin kle twin')
  })
  it('distributes syllables over music lines by note count', () => {
    const tune = 'X:1\nL:1/8\nK:C\nC2C2|G4|]\nA2A2|G4|]'
    const next = setLyrics(tune, 'きらきらひかる')
    expect(next).toBe('X:1\nL:1/8\nK:C\nC2C2|G4|]\nw:き ら き\nA2A2|G4|]\nw:ら ひ か')
    expect(getLyrics(next)).toBe('きらきらひか')
  })
  it('ignores chord symbols when counting notes and replaces old lyrics', () => {
    const tune = 'K:C\n"C"C2"G"D2|]\nw:old'
    expect(setLyrics(tune, 'あい')).toBe('K:C\n"C"C2"G"D2|]\nw:あ い')
  })
  it('only adds lyrics to the first voice', () => {
    const next = setLyrics(addLeftHand(TUNE), 'どれみふぁそ')
    expect(next).toContain('C2D2E2F2|G8|]\nw:ど れ み ふぁ そ\nV:2')
  })
})
