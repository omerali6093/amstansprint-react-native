/**
 * src/offline/seed.ts
 * Bundled mission and quiz data seeded into the local SQLite DB on first launch.
 * Mirrors the pharma-rush offline seed data.
 */
import { query, run } from './db'

const MISSIONS = [
  {
    id: 'mission-bs-1', key: 'bloodstream_1', world: 'Bloodstream', level: 1,
    title: 'First Infusion', description: 'Navigate the bloodstream and collect your first batch of medicines.',
    difficulty: 1, timeLimit: 180, maxHealth: 100, objectiveTarget: 15,
    quizAt: '[90]', quizSeconds: 12,
    rewardXp: 120, rewardCoins: 30, rewardQuizXp: 40, rewardMaxXp: 600, rewardMaxCoins: 200
  },
  {
    id: 'mission-bs-2', key: 'bloodstream_2', world: 'Bloodstream', level: 2,
    title: 'Pathogen Surge', description: 'More pathogens blocking the vascular highway. Speed is key.',
    difficulty: 2, timeLimit: 180, maxHealth: 100, objectiveTarget: 20,
    quizAt: '[60,120]', quizSeconds: 12,
    rewardXp: 180, rewardCoins: 45, rewardQuizXp: 40, rewardMaxXp: 800, rewardMaxCoins: 300
  },
  {
    id: 'mission-bs-3', key: 'bloodstream_3', world: 'Bloodstream', level: 3,
    title: 'Haematology Rush', description: 'Deep in the capillary bed — expert haematology quiz awaits.',
    difficulty: 3, timeLimit: 180, maxHealth: 100, objectiveTarget: 25,
    quizAt: '[60,120,165]', quizSeconds: 12,
    rewardXp: 250, rewardCoins: 65, rewardQuizXp: 50, rewardMaxXp: 1000, rewardMaxCoins: 400
  },
  {
    id: 'mission-ht-1', key: 'heart_1', world: 'Heart', level: 4,
    title: 'Cardiac Corridor', description: 'Sprint through the cardiac chambers — the heart never stops.',
    difficulty: 2, timeLimit: 180, maxHealth: 100, objectiveTarget: 18,
    quizAt: '[90]', quizSeconds: 14,
    rewardXp: 200, rewardCoins: 50, rewardQuizXp: 50, rewardMaxXp: 900, rewardMaxCoins: 350
  },
  {
    id: 'mission-ht-2', key: 'heart_2', world: 'Heart', level: 5,
    title: 'Valve Storm', description: 'The aortic valve is under pressure. Cardiology expertise required.',
    difficulty: 3, timeLimit: 180, maxHealth: 100, objectiveTarget: 22,
    quizAt: '[60,120]', quizSeconds: 14,
    rewardXp: 280, rewardCoins: 70, rewardQuizXp: 55, rewardMaxXp: 1100, rewardMaxCoins: 450
  },
  {
    id: 'mission-ln-1', key: 'lungs_1', world: 'Lungs', level: 6,
    title: 'Airway Sprint', description: 'Race through the bronchioles — every breath counts.',
    difficulty: 2, timeLimit: 180, maxHealth: 100, objectiveTarget: 20,
    quizAt: '[90]', quizSeconds: 14,
    rewardXp: 220, rewardCoins: 55, rewardQuizXp: 50, rewardMaxXp: 950, rewardMaxCoins: 380
  },
  {
    id: 'mission-ln-2', key: 'lungs_2', world: 'Lungs', level: 7,
    title: 'Alveolar Overdrive', description: 'Deep in the alveoli — pulmonology mastery required.',
    difficulty: 3, timeLimit: 180, maxHealth: 100, objectiveTarget: 25,
    quizAt: '[60,120,165]', quizSeconds: 14,
    rewardXp: 300, rewardCoins: 80, rewardQuizXp: 60, rewardMaxXp: 1200, rewardMaxCoins: 500
  },
]

const QUIZ_QUESTIONS = [
  {
    id: 'q1', scenario: 'A 45-year-old presents with chest pain radiating to the left arm.',
    question: 'What is the most likely diagnosis?',
    options: JSON.stringify(['Acute MI', 'Pulmonary embolism', 'Aortic dissection', 'Pericarditis']),
    correctIndex: 0, explanation: 'Classic presentation of acute myocardial infarction with radiation to left arm.',
    difficulty: 1, topics: JSON.stringify(['cardiology', 'emergency']), vitals: JSON.stringify({ hr: 110, bp: '90/60', spo2: 96 })
  },
  {
    id: 'q2', scenario: 'A patient has sudden onset dyspnoea and pleuritic chest pain after a long flight.',
    question: 'What is the first-line investigation?',
    options: JSON.stringify(['CT pulmonary angiography', 'Chest X-ray', 'ECG', 'D-dimer']),
    correctIndex: 3, explanation: 'D-dimer is the first-line screening test for PE. If elevated, proceed to CTPA.',
    difficulty: 1, topics: JSON.stringify(['pulmonology', 'emergency']), vitals: JSON.stringify({ hr: 118, bp: '110/70', spo2: 92 })
  },
  {
    id: 'q3', scenario: 'A patient receives 500mg amoxicillin. 30 minutes later they develop urticaria and bronchospasm.',
    question: 'What is the immediate treatment?',
    options: JSON.stringify(['Adrenaline 0.5mg IM', 'Chlorphenamine IV', 'Hydrocortisone IV', 'Salbutamol nebuliser']),
    correctIndex: 0, explanation: 'Anaphylaxis requires immediate IM adrenaline 0.5mg (1:1000) as the first-line treatment.',
    difficulty: 1, topics: JSON.stringify(['pharmacology', 'emergency']), vitals: JSON.stringify({ hr: 130, bp: '80/50', spo2: 94 })
  },
  {
    id: 'q4', scenario: 'A 70-year-old with known AF is started on warfarin. INR comes back at 6.2.',
    question: 'What is the most appropriate management?',
    options: JSON.stringify(['Stop warfarin, give vitamin K', 'Continue warfarin, recheck in 48h', 'Switch to DOAC', 'Give FFP immediately']),
    correctIndex: 0, explanation: 'INR >5 without bleeding: withhold warfarin and give low-dose vitamin K 1-3mg orally.',
    difficulty: 2, topics: JSON.stringify(['haematology', 'pharmacology']), vitals: null
  },
  {
    id: 'q5', scenario: 'A COPD patient presents with worsening breathlessness and sputum production.',
    question: 'Which bronchodilator is first-line in an acute COPD exacerbation?',
    options: JSON.stringify(['Salbutamol nebuliser', 'Tiotropium inhaler', 'Salmeterol inhaler', 'Ipratropium IV']),
    correctIndex: 0, explanation: 'Short-acting beta-2 agonists (salbutamol) via nebuliser are first-line in acute COPD exacerbation.',
    difficulty: 1, topics: JSON.stringify(['pulmonology', 'pharmacology', 'respiratory']), vitals: JSON.stringify({ hr: 105, bp: '130/85', spo2: 88 })
  },
  {
    id: 'q6', scenario: 'A 25-year-old medical student has Hb 9.2, MCV 68, low ferritin.',
    question: 'What type of anaemia is this?',
    options: JSON.stringify(['Iron deficiency anaemia', 'B12 deficiency', 'Haemolytic anaemia', 'Aplastic anaemia']),
    correctIndex: 0, explanation: 'Low Hb + low MCV + low ferritin = microcytic hypochromic anaemia from iron deficiency.',
    difficulty: 1, topics: JSON.stringify(['haematology']), vitals: null
  },
  {
    id: 'q7', scenario: 'A patient in the ICU has septic shock. MAP is 58 mmHg after 30mL/kg IV fluids.',
    question: 'What is the next step?',
    options: JSON.stringify(['Start noradrenaline', 'Give more IV fluids', 'Start dobutamine', 'Transfuse packed red cells']),
    correctIndex: 0, explanation: 'If MAP remains <65 after adequate fluid resuscitation, start vasopressors — noradrenaline is first-line.',
    difficulty: 2, topics: JSON.stringify(['emergency', 'pharmacology', 'critical care']), vitals: JSON.stringify({ hr: 128, bp: '75/45', spo2: 95 })
  },
  {
    id: 'q8', scenario: 'A patient has a PE confirmed on CTPA. They are haemodynamically stable.',
    question: 'What is the preferred anticoagulation?',
    options: JSON.stringify(['DOAC (rivaroxaban or apixaban)', 'Unfractionated heparin IV', 'LMWH alone', 'Warfarin only']),
    correctIndex: 0, explanation: 'DOACs are first-line for treatment of PE in stable patients (NICE 2020).',
    difficulty: 2, topics: JSON.stringify(['pulmonology', 'haematology', 'pharmacology']), vitals: null
  },
  {
    id: 'q9', scenario: 'An 8-year-old child presents with sudden onset wheeze and SpO2 92% on air.',
    question: 'What is the immediate management?',
    options: JSON.stringify(['Salbutamol nebuliser + oxygen', 'IV aminophylline', 'Oral prednisolone only', 'Intubate immediately']),
    correctIndex: 0, explanation: 'Moderate acute asthma: immediate salbutamol nebulised + high-flow oxygen to maintain SpO2 94–98%.',
    difficulty: 1, topics: JSON.stringify(['respiratory', 'emergency', 'pulmonology']), vitals: JSON.stringify({ hr: 122, bp: '100/65', spo2: 92 })
  },
  {
    id: 'q10', scenario: 'A patient on methotrexate for RA develops mouth ulcers and low WBC.',
    question: 'What drug should always be prescribed alongside methotrexate?',
    options: JSON.stringify(['Folic acid', 'Folinic acid (rescue)', 'Vitamin B12', 'Ferrous sulphate']),
    correctIndex: 0, explanation: 'Folic acid 5mg weekly reduces methotrexate side effects (mucositis, bone marrow suppression).',
    difficulty: 2, topics: JSON.stringify(['pharmacology']), vitals: null
  },
]

export function seedDatabase(): void {
  const existing = query<{ id: string }>('SELECT id FROM missions LIMIT 1')
  if (existing.length > 0) return // already seeded

  for (const m of MISSIONS) {
    run(
      `INSERT OR IGNORE INTO missions
        (id, key, world, level, title, description, difficulty, timeLimit, maxHealth, objectiveTarget,
         quizAt, quizSeconds, rewardXp, rewardCoins, rewardQuizXp, rewardMaxXp, rewardMaxCoins)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [m.id, m.key, m.world, m.level, m.title, m.description, m.difficulty, m.timeLimit, m.maxHealth,
       m.objectiveTarget, m.quizAt, m.quizSeconds, m.rewardXp, m.rewardCoins, m.rewardQuizXp, m.rewardMaxXp, m.rewardMaxCoins]
    )
  }

  for (const q of QUIZ_QUESTIONS) {
    run(
      `INSERT OR IGNORE INTO quiz_questions
        (id, scenario, question, options, correctIndex, explanation, difficulty, topics, vitals)
       VALUES (?,?,?,?,?,?,?,?,?)`,
      [q.id, q.scenario, q.question, q.options, q.correctIndex, q.explanation, q.difficulty, q.topics, q.vitals]
    )
  }
}
