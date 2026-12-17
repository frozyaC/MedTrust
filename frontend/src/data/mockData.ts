import { Patient, AnswerData } from '../types';


export const MOCK_PATIENTS: Patient[] = [
  {
    id: 'crm-1001',
    dms_policy: 'МедГарант Плюс Базовый',

    name: 'Иванова Анна Петровна',
    age: 34,
    sex: 'Ж',
    allergies: ['пенициллин'],
    chronic: [],
    contraindications: [],
    lastVisit: '12.05.2025',
  },
  {
    id: 'crm-1002',
    dms_policy: 'МедГарант Плюс Расширенный',

    name: 'Петров Иван Ильич',
    age: 58,
    sex: 'М',
    allergies: [],
    chronic: ['гипертония'],
    contraindications: ['НПВС'],
    lastVisit: '04.04.2025',
  },
  {
    id: 'crm-1003',
    dms_policy: 'ВитаПолис Базовый',

    name: 'Смирнова Ольга Викторовна',
    age: 27,
    sex: 'Ж',
    allergies: [],
    chronic: [],
    contraindications: ['беременность 12 недель'],
    lastVisit: '18.01.2025',
  },
  {
    id: 'crm-1004',
    dms_policy: 'ВитаПолис Расширенный',

    name: 'Кузнецова Мария Сергеевна',
    age: 29,
    sex: 'Ж',
    allergies: [],
    chronic: [],
    contraindications: ['беременность 8 недель'],
    lastVisit: '03.09.2025',
  },
  {
    id: 'crm-1005',
    dms_policy: 'КардиоЩит Базовый',

    name: 'Орлова Елена Андреевна',
    age: 36,
    sex: 'Ж',
    allergies: [],
    chronic: [],
    contraindications: ['беременность 32 недели'],
    lastVisit: '21.09.2025',
  },
  {
    id: 'crm-1006',
    dms_policy: 'КардиоЩит Расширенный',

    name: 'Соколов Дмитрий Николаевич',
    age: 61,
    sex: 'М',
    allergies: [],
    chronic: ['инфаркт миокарда'],
    contraindications: [],
    lastVisit: '11.08.2025',
  },
  {
    id: 'crm-1007',
    dms_policy: 'МедГарант Плюс Расширенный',

    name: 'Волкова Ирина Алексеевна',
    age: 45,
    sex: 'Ж',
    allergies: [],
    chronic: ['бронхиальная астма'],
    contraindications: [],
    lastVisit: '02.07.2025',
  },
  {
    id: 'crm-1008',
    dms_policy: 'ВитаПолис Базовый',

    name: 'Морозов Павел Викторович',
    age: 52,
    sex: 'М',
    allergies: [],
    chronic: ['сахарный диабет 2-го типа'],
    contraindications: [],
    lastVisit: '19.06.2025',
  },
  {
    id: 'crm-1009',
    dms_policy: 'КардиоЩит Базовый',

    name: 'Лебедев Сергей Иванович',
    age: 67,
    sex: 'М',
    allergies: [],
    chronic: ['рак лёгкого'],
    contraindications: [],
    lastVisit: '14.05.2025',
  },
  {
    id: 'crm-1010',
    dms_policy: 'ВитаПолис Расширенный',

    name: 'Федорова Нина Васильевна',
    age: 74,
    sex: 'Ж',
    allergies: [],
    chronic: [],
    contraindications: [],
    lastVisit: '28.04.2025',
  },
  {
    id: 'crm-1011',
    dms_policy: 'КардиоЩит Расширенный',

    name: 'Егоров Борис Петрович',
    age: 83,
    sex: 'М',
    allergies: [],
    chronic: [],
    contraindications: [],
    lastVisit: '09.03.2025',
  },
];

export const MOCK_ANSWERS: Record<string, AnswerData> = {
  gastro: {
    question: 'Как подготовиться к гастроскопии?',
    timestamp: '14:32',
    sections: [
      {
        key: 'summary',
        title: 'Кратко',
        text: 'За 6–8 часов до процедуры нельзя есть, за 2 часа — пить.',
        citations: ['W1'],
      },
      {
        key: 'prep',
        title: 'Подготовка',
        text: 'Утром не завтракать. Можно пить негазированную воду в небольшом объёме за 2 часа до исследования.',
        citations: ['W2'],
      },
      {
        key: 'important',
        title: 'Важно',
        text: 'У пациента указана аллергия на пенициллин — обязательно сообщить врачу-эндоскописту перед началом процедуры.',
        citations: ['W1', 'W2'],
      },
      {
        key: 'contraindications',
        title: 'Противопоказания',
        text: 'При наличии хронических патологий или беременности — требуется предварительное согласование с гастроэнтерологом.',
        citations: ['W2'],
      },
    ],
    sources: [
      {
        id: 'W1',
        sourceType: 'wiki',
        usedInAnswer: true,
        title: 'Подготовка к гастроскопии — wiki.js',
        wikiDate: 'обновлено 12.03.2024',
        quote: 'За 6–8 часов до исследования исключить приём пищи. При наличии аллергических реакций в анамнезе проинформировать медперсонал.',
        url: 'https://wiki.clinic.local/prep/gastroscopy',
      },
      {
        id: 'W2',
        sourceType: 'wiki',
        usedInAnswer: true,
        title: 'Клинические рекомендации по ЭГДС — wiki.js',
        wikiDate: 'обновлено 01.02.2024',
        quote: 'Пациентам с аллергией на пенициллин необходимо сообщить врачу для корректировки премедикации и местного обезболивания.',
        url: 'https://wiki.clinic.local/guidelines/egds',
      },
    ],
  },
};
