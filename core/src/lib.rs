#[macro_use]
extern crate napi_derive;

use std::collections::HashMap;
use napi::bindgen_prelude::*;

const MAX_RULES: usize = 256;
const MIN_GAIN: usize = 6;
const START: u8 = 0x1E;

#[napi(object)]
pub struct RuleBin {
    pub token: Buffer,
    pub value: Buffer,
}

#[napi(object)]
pub struct EncodeResult {
    pub seed: Buffer,
    pub rules: Vec<RuleBin>,
}

fn make_token(id: u16) -> Vec<u8> {
    vec![START, (id >> 8) as u8, (id & 0xFF) as u8]
}

fn parse_rules(matrix: &[u8]) -> Vec<(Vec<u8>, Vec<u8>)> {
    let mut rules = Vec::new();
    let mut cursor = 0;
    while cursor + 5 <= matrix.len() {
        let token_len = matrix[cursor] as usize;
        let value_len = u32::from_be_bytes([
            matrix[cursor + 1],
            matrix[cursor + 2],
            matrix[cursor + 3],
            matrix[cursor + 4],
        ]) as usize;
        cursor += 5;
        if cursor + token_len + value_len > matrix.len() {
            break;
        }
        let token = matrix[cursor..cursor + token_len].to_vec();
        cursor += token_len;
        let value = matrix[cursor..cursor + value_len].to_vec();
        cursor += value_len;
        rules.push((token, value));
    }
    rules.sort_by(|a, b| b.0.len().cmp(&a.0.len()));
    rules
}

fn apply_rules_fixpoint(seed: &mut Vec<u8>, rules: &[(Vec<u8>, Vec<u8>)]) {
    loop {
        let mut changed = false;
        for (token, value) in rules.iter() {
            let mut out = Vec::with_capacity(seed.len());
            let mut i = 0;
            while i < seed.len() {
                if i + token.len() <= seed.len() && &seed[i..i + token.len()] == token {
                    out.extend_from_slice(value);
                    i += token.len();
                    changed = true;
                } else {
                    out.push(seed[i]);
                    i += 1;
                }
            }
            *seed = out;
        }
        if !changed {
            break;
        }
    }
}

#[napi]
pub fn encode_grammar(input: Buffer, matrix: Buffer) -> EncodeResult {
    let mut seed = input.to_vec();
    let global_rules = parse_rules(matrix.as_ref());
    apply_rules_fixpoint(&mut seed, &global_rules);

    let mut new_rules: Vec<RuleBin> = Vec::new();
    let mut next_id: u16 = 1;

    for layer in 0..6 {
        let window = 4 + layer * 2;
        if window >= seed.len() {
            break;
        }

        let mut freq: HashMap<Vec<u8>, usize> = HashMap::new();
        for w in seed.windows(window) {
            if w.contains(&START) {
                continue;
            }
            *freq.entry(w.to_vec()).or_insert(0) += 1;
        }

        let mut candidates: Vec<(Vec<u8>, usize)> = freq
            .into_iter()
            .filter(|(p, c)| p.len() * c > p.len() + MIN_GAIN)
            .collect();

        candidates.sort_by(|a, b| (b.0.len() * b.1).cmp(&(a.0.len() * a.1)));

        let mut applied = 0;
        for (pattern, _) in candidates {
            if applied >= MAX_RULES {
                break;
            }
            let token = make_token(next_id);
            let mut out = Vec::with_capacity(seed.len());
            let mut i = 0;
            let mut found = false;

            while i < seed.len() {
                if i + pattern.len() <= seed.len() && &seed[i..i + pattern.len()] == pattern {
                    out.extend_from_slice(&token);
                    i += pattern.len();
                    found = true;
                } else {
                    out.push(seed[i]);
                    i += 1;
                }
            }

            if found && out.len() < seed.len() {
                new_rules.push(RuleBin {
                    token: Buffer::from(token.clone()),
                    value: Buffer::from(pattern.clone()),
                });
                seed = out;
                next_id += 1;
                applied += 1;
            }
        }

        if applied == 0 {
            break;
        }
    }

    EncodeResult {
        seed: Buffer::from(seed),
        rules: new_rules,
    }
}

#[napi]
pub fn decode_grammar(seed: Buffer, matrix: Buffer) -> Buffer {
    let mut data = seed.to_vec();
    let rules = parse_rules(matrix.as_ref());
    apply_rules_fixpoint(&mut data, &rules);
    Buffer::from(data)
}
