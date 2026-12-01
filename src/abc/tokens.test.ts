import { describe, expect, it } from 'vitest'
import { editNote, fillRest, parseNote, lenToUnits, noteMidi, unitsToLen } from './tokens'
import { addLeftHand, syncVoiceBars } from './voices'

describe('parseNote', () => {
  it('splits a note token into parts', () => {
    expect(parseNote('"G"^c\'3/2- ')).toEqual({
      prefix: '"G"', acc: '^', name: 'c', oct: "'", len: '3/2', tie: '-', suffix: ' ',
    })
  })
  it('accepts rests and rejects non-notes', () => {
    expect(parseNote('z4')?.name).toBe('z')
    expect(parseNote('|')).toBeNull()
    expect(parseNote('[CEG]2')).toBeNull()
  })
})

describe('noteMidi', () => {
  it('returns the MIDI number of a note token, or null for rests', () => {
    expect(noteMidi('"C"c2')).toBe(72)
    expect(noteMidi('_B,')).toBe(58)
    expect(noteMidi('z2')).toBeNull()
  })
})

describe('length units', () => {
  it('converts both ways', () => {
    expect(lenToUnits('')).toBe(1)
    expect(lenToUnits('3/2')).toBe(1.5)
    expect(lenToUnits('/')).toBe(0.5)
    expect(lenToUnits('/4')).toBe(0.25)
    expect(unitsToLen(1)).toBe('')
    expect(unitsToLen(0.75)).toBe('3/4')
    expect(unitsToLen(6)).toBe('6')
  })
})

describe('editNote', () => {
  it('moves pitch by diatonic steps across octaves', () => {
    expect(editNote('B2', { kind: 'step', delta: 1 })).toBe('c2')
    expect(editNote('C2', { kind: 'step', delta: -1 })).toBe('B,2')
    expect(editNote('"C"^c\'2', { kind: 'step', delta: 1 })).toBe('"C"^d\'2')
  })
  it('leaves rests unchanged when moving pitch', () => {
    expect(editNote('z2', { kind: 'step', delta: 1 })).toBe('z2')
  })
  it('sets the length', () => {
    expect(editNote('C2-', { kind: 'length', len: '4' })).toBe('C4-')
    expect(editNote('C2', { kind: 'length', len: '' })).toBe('C')
  })
  it('toggles a dot', () => {
    expect(editNote('C2', { kind: 'dot' })).toBe('C3')
    expect(editNote('C3', { kind: 'dot' })).toBe('C2')
    expect(editNote('C', { kind: 'dot' })).toBe('C3/2')
  })
  it('toggles accidentals', () => {
    expect(editNote('C2', { kind: 'accidental', acc: '^' })).toBe('^C2')
    expect(editNote('^C2', { kind: 'accidental', acc: '^' })).toBe('C2')
    expect(editNote('^C2', { kind: 'accidental', acc: '_' })).toBe('_C2')
  })
  it('toggles a tie', () => {
    expect(editNote('C2 ', { kind: 'tie' })).toBe('C2- ')
    expect(editNote('C2-', { kind: 'tie' })).toBe('C2')
  })
  it('returns null for tokens it cannot edit', () => {
    expect(editNote('[CEG]', { kind: 'step', delta: 1 })).toBeNull()
  })
})

describe('fillRest', () => {
  it('keeps the rest of the duration as a rest after a shorter note', () => {
    expect(fillRest('z8', 'C,4')).toEqual({ text: 'C,4z4', remainder: { start: 3, end: 5 } })
    expect(fillRest('z2 ', 'C')).toEqual({ text: 'Cz ', remainder: { start: 1, end: 2 } })
  })
  it('replaces the rest outright when the note is as long or longer', () => {
    expect(fillRest('z2', 'C2')).toEqual({ text: 'C2', remainder: null })
    expect(fillRest('z2', 'C4')).toEqual({ text: 'C4', remainder: null })
  })
})

describe('syncVoiceBars', () => {
  const base = 'X:1\nM:4/4\nL:1/8\nK:C\nC8|D8|]'
  it('pads the accompaniment with rests when the melody grows', () => {
    const two = addLeftHand(base)
    const grown = two.replace('D8|]', 'D8|E8|F8|]')
    expect(syncVoiceBars(grown)).toContain('V:2 clef=bass\nz8|z8|z8|z8|]')
  })
  it('leaves balanced or single-voice scores alone', () => {
    const two = addLeftHand(base)
    expect(syncVoiceBars(two)).toBe(two)
    expect(syncVoiceBars(base)).toBe(base)
  })
})
