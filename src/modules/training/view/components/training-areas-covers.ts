/**
 * Cover art for the training areas and their subjects, mirroring the app's
 * `subjects_data.dart` (`subjectsAreaFromTitle`, `subjectsAreaCover`,
 * `subjectCoverAsset`) and the short titles of `training_area_models.dart`.
 * Paintings live in /public/covers.
 */

export interface TrainingAreaArt {
  /** Short title printed on the painting ("Ciências da Natureza"). */
  title: string;
  cover: string;
  /** CSS object-position used when the poster is cropped into the wide banner. */
  bannerPosition: string;
}

/** Fallback painting for disciplines the app has no art for. */
const DEFAULT_COVER = "/covers/questoes.jpg";

/** Banner focus of the app's `_bannerFocus` (Alignment(0, -0.3) → 35%). */
const DEFAULT_BANNER_POSITION = "50% 35%";

const AREA_ART: Record<string, TrainingAreaArt> = {
  "ciencias da natureza e suas tecnologias": {
    title: "Ciências da Natureza",
    cover: "/covers/natureza.jpg",
    bannerPosition: DEFAULT_BANNER_POSITION,
  },
  "ciencias humanas e suas tecnologias": {
    title: "Ciências Humanas",
    cover: "/covers/humanas.jpg",
    bannerPosition: DEFAULT_BANNER_POSITION,
  },
  "linguagens, codigos e suas tecnologias": {
    title: "Linguagens",
    cover: "/covers/linguagens.jpg",
    bannerPosition: DEFAULT_BANNER_POSITION,
  },
  "matematica e suas tecnologias": {
    title: "Matemática",
    cover: "/covers/matematica.jpg",
    // Vitruvian face sits lower: Alignment(0, 0.25).
    bannerPosition: "50% 62.5%",
  },
  oab: {
    title: "Ordem dos Advogados do Brasil",
    cover: "/covers/oab.jpg",
    // Solomon's throne sits higher: Alignment(0, -0.75).
    bannerPosition: "50% 12.5%",
  },
  revalida: {
    title: "Revalida",
    cover: "/covers/revalida.jpg",
    bannerPosition: DEFAULT_BANNER_POSITION,
  },
  "residencia medica": {
    title: "Residência Médica",
    cover: "/covers/residencia.jpg",
    bannerPosition: DEFAULT_BANNER_POSITION,
  },
};

const SUBJECT_FILES: Record<string, string> = {
  filosofia: "filosofia",
  geografia: "geografia",
  historia: "historia",
  sociologia: "sociologia",
  biologia: "biologia",
  fisica: "fisica",
  quimica: "quimica",
  portugues: "portugues",
  literatura: "literatura",
  gramatica: "gramatica",
  "interpretacao de texto": "interpretacao",
  ingles: "ingles",
  espanhol: "espanhol",
  artes: "artes",
  "educacao fisica": "educacao_fisica",
  "matematica geral": "matematica_geral",
  geometria: "geometria",
  algebra: "algebra",
  estatistica: "estatistica",
  probabilidade: "probabilidade",
  // OAB
  "direito administrativo": "direito_administrativo",
  "direito ambiental": "direito_ambiental",
  "direito civil": "direito_civil",
  "direito constitucional": "direito_constitucional",
  "direito eleitoral": "direito_eleitoral",
  "direito empresarial": "direito_empresarial",
  "direito financeiro": "direito_financeiro",
  "direito internacional": "direito_internacional",
  "direito penal": "direito_penal",
  "direito previdenciario": "direito_previdenciario",
  "direito processual civil": "direito_processual_civil",
  "direito processual penal": "direito_processual_penal",
  "direito processual do trabalho": "direito_processual_do_trabalho",
  "direito tributario": "direito_tributario",
  "direito do consumidor": "direito_do_consumidor",
  "direito do trabalho": "direito_do_trabalho",
  "direitos humanos": "direitos_humanos",
  "estatuto da crianca e do adolescente": "eca",
  "filosofia do direito": "filosofia_do_direito",
  "etica profissional": "etica_profissional",
  // Revalida / Residência Médica
  "clinica medica": "clinica_medica",
  cirurgia: "cirurgia",
  pediatria: "pediatria",
  "ginecologia e obstetricia": "ginecologia_obstetricia",
  "medicina preventiva": "medicina_preventiva",
  "medicina de familia e comunidade": "medicina_preventiva",
};

/** Accent-insensitive, trimmed, lower-case form used as the lookup key. */
function plain(value: string) {
  return value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

/** Painting, short title and banner focus for a discipline (area). */
export function trainingAreaArt(discipline: string): TrainingAreaArt {
  return (
    AREA_ART[plain(discipline)] ?? {
      title: discipline,
      cover: DEFAULT_COVER,
      bannerPosition: DEFAULT_BANNER_POSITION,
    }
  );
}

/** Square cover for a subject, falling back to its area's painting. */
export function trainingSubjectCover(subject: string, discipline: string): string {
  const file = SUBJECT_FILES[plain(subject)];
  return file ? `/covers/subjects/${file}.jpg` : trainingAreaArt(discipline).cover;
}

/** The four ENEM areas in the order of the app's Questões grid (training_area_models.dart). */
const ENEM_AREA_ORDER = [
  "ciencias da natureza e suas tecnologias",
  "ciencias humanas e suas tecnologias",
  "linguagens, codigos e suas tecnologias",
  "matematica e suas tecnologias",
];

/** Areas in the app's order (Natureza, Humanas, Linguagens, Matemática); others keep the API order, after them. */
export function sortTrainingAreas(disciplines: string[]): string[] {
  const rank = (discipline: string) => {
    const index = ENEM_AREA_ORDER.indexOf(plain(discipline));
    return index < 0 ? ENEM_AREA_ORDER.length : index;
  };
  return [...disciplines].sort((a, b) => rank(a) - rank(b));
}

/** "Foco Medicina": Vestibular de Medicina leads with Natureza (trainingAreaFocusTag). */
export function trainingAreaFocusTag(isMedicina: boolean, discipline: string): string | null {
  return isMedicina && plain(discipline) === ENEM_AREA_ORDER[0] ? "Foco Medicina" : null;
}
