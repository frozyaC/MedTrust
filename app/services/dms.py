"""Exact coverage lookup in the indexed demonstration DMS article."""
import re
from dataclasses import dataclass

ARTICLE = "kb_kardio_klinika/02_klinika/programmy_dms.md"
# Aliases identify services only. All coverage decisions come from Wiki rows.
SERVICES = {
    "Приём кардиолога": r"кардиолог[ауеом]*",
    "Приём аритмолога": r"аритмолог[ауеом]*",
    "Приём кардиохирурга": r"кардиохирург[ауеом]*",
    "ЭхоКГ": r"эхо[- ]?кг|эхокардиограф\w*|узи сердца",
    "Холтер": r"холтер\w*|суточн\w* монитор\w* экг|монитор\w* экг",
    "СМАД": r"смад|монитор\w* (?:артериального давления|ад)",
    "УЗДГ": r"уздг|узи сосудов",
    "Липидограмма": r"липидограмм\w*",
    "Нагрузочные тесты": r"нагрузочн\w* тест\w*|тредмил\w*|велоэргометр\w*",
    "Кардиореабилитация": r"кардиореабилитаци\w*",
    "ЭКГ в покое": r"экг|электрокардиограмм\w*",
}
INSURANCE = re.compile(r"\b(?:дмс|добровольн\w* медицинск\w* страховани\w*|страховк\w*|страхов(?:ая|ой|ую)|по полису|покрыва\w*|покрытие)\b", re.I)
COMPANY = re.compile(r"\b(?:МедГарант|КардиоЩит\w*|ВитаПолис\w*)\b", re.I)
FOLLOW = re.compile(r"^(?:(?:а|и) )?(?:по |для |насчёт |что с |тогда )?", re.I)
SERVICE_FRAGMENT = re.compile(
    r"(?:(?:при[её]м|консультаци\w*) )?(?:" + "|".join(SERVICES.values()) + r")(?: в покое)?", re.I
)


def services(text: str) -> list[str]:
    found = []
    for name, pattern in SERVICES.items():
        text, count = re.subn(rf"\b(?:{pattern})\b", " ", text, flags=re.I)
        if count:
            found.append(name)
    return found


def is_lookup(question: str, previous: str = "") -> bool:
    if re.search(r"\bомс\b", question, re.I) and not re.search(r"\bдмс\b", question, re.I):
        return False
    if INSURANCE.search(question) or COMPANY.search(question):
        return True
    if not previous.startswith("ДМС"):
        return False
    short = FOLLOW.sub("", question.strip()).strip(" ?.!")
    return bool(SERVICE_FRAGMENT.fullmatch(short) or re.fullmatch(
        r"(?:какие )?документ\w*|что входит|что не входит",
        short, re.I,
    ))


@dataclass
class Lookup:
    answer: str
    docs: list[dict]
    resolved: str
    follow_up: bool = False
    clarification: bool = False
    confirmed: bool = True


def lookup(question: str, patient: dict | None, chunks: list[dict],
           previous: str = "", last_question: str = "") -> Lookup:
    """Match one program only. Never infer a negative from a missing row."""
    missing = "ДМС. Покрытие не подтверждено. Уточните условия у страховой компании."
    if not chunks:
        return Lookup(missing, [], question, confirmed=False)
    intro, *sections = chunks
    if not intro["content"].startswith("# "):
        return Lookup(missing, [], question, confirmed=False)
    if re.search(r"документ|паспорт|гарантийн\w* письм|работаете ли|принимаете ли по", question, re.I) and not services(question):
        return Lookup("ДМС. " + intro["content"].partition("\n")[2].strip() + " [W1]", [intro], question)

    plans = {}
    for doc in sections:
        heading = doc["content"].partition("\n")[0]
        if heading.startswith("## ") and " · " in heading:
            company, program = heading[3:].split(" · ", 1)
            plans[company, program] = doc

    companies = {c for c, _ in plans if re.search(rf"\b{re.escape(c)}[аеу]?\b", question, re.I)}
    # A shorter service list can be the prefix of a longer one. Only the complete
    # quoted list identifies a program. Individual services are the subject of the query.
    quoted = re.findall(r'[«"]([^»"]+)[»"]', question)
    programs = {p for _, p in plans if any(p.casefold() == value.casefold() for value in quoted)}
    explicit = bool(companies or programs)
    follow = previous.startswith("ДМС") and not INSURANCE.search(question)
    profile = patient or {}
    candidates = []
    profile_pair = (profile.get("dms_company"), profile.get("dms_program"))
    for company, program in plans:
        if explicit:
            if (not companies or company in companies) and (not programs or program in programs):
                candidates.append((company, program))
        elif follow and previous.splitlines()[0] == f"ДМС · {company} · {program} [W1]":
            candidates.append((company, program))
        elif not follow or " · " not in previous.splitlines()[0]:
            if (company, program) == profile_pair:
                candidates.append((company, program))

    named = re.findall(r'(?:программ\w*|компани\w*|дмс|страхов\w*)\s+[«"]([^»"]+)[»"]', question, re.I)
    if any(value.casefold() not in {n.casefold() for n in companies | programs} for value in named):
        return Lookup(missing, [], question, confirmed=False)
    if not programs and re.search(r"\bпрограмм[аеыуой]+\s+(?!ДМС\b)[А-ЯЁA-Z][\w-]+", question):
        return Lookup(missing, [], question, confirmed=False)
    if len(companies) == 1 and not programs and profile_pair in candidates:
        candidates = [profile_pair]
    if len(candidates) != 1:
        if (not explicit and all(profile_pair)) or (companies and programs and not candidates):
            return Lookup(missing, [], question, confirmed=False)
        return Lookup("ДМС. Уточните страховую компанию и программу, чтобы проверить покрытие услуги.",
                      [], question, follow, clarification=True, confirmed=False)

    company, program = candidates[0]
    doc = plans[company, program]
    label = f"{company} · {program}"
    service_question = re.sub(re.escape(program), "", question, flags=re.I) if programs else question
    wanted = services(service_question)
    if not wanted and (follow or re.fullmatch(r"а (?:по )?дмс[?.! ]*", question, re.I)):
        if not re.search(r"что (?:не )?входит|какие услуги|перечень|список", question, re.I):
            wanted = services(last_question)
            follow = bool(wanted) or follow
    rows = [row for row in doc["content"].splitlines() if row.startswith("- ") and " — " in row]
    if not wanted and not re.search(
        r"что (?:можно|(?:не )?входит|доступно|покры|по дмс)|какие |услуг\w*|перечень|список|программ\w*|покрытие|^дмс[?.! ]*$",
        question, re.I,
    ) and not explicit:
        return Lookup(missing, [], question, follow, confirmed=False)
    if wanted:
        selected = [row for row in rows if any(row.startswith("- " + name) for name in wanted)]
    else:
        excluded = re.search(r"не (?:вход|покры|включ)", question, re.I)
        status = "не входит в программу." if excluded else "входит в программу."
        selected = [row for row in rows if row.endswith(" — " + status)]
    if not selected or (wanted and len(selected) != len(wanted)):
        return Lookup(missing, [], question, follow, confirmed=False)
    resolved = f"ДМС · {label}. " + (", ".join(wanted) if wanted else question)
    lines = [f"ДМС · {label} [W1]", *selected]
    if not wanted:
        lines.append("Если услуги нет в перечне, уточните покрытие у страховой компании.")
    if all("не входит в программу" in row for row in selected):
        lines.append("Предложите платную запись. [W2]")
    else:
        lines.append("Для записи проверьте паспорт, полис ДМС, направление и гарантийное письмо страховой компании. [W2]")
    return Lookup("\n".join(lines), [doc, intro], resolved, follow)
