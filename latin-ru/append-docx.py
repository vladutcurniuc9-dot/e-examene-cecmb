"""Append the 200 exercises and their supplied key to the Russian Latin bank."""
import json
import re
import sys
from collections import Counter
from pathlib import Path
from zipfile import ZipFile

from lxml import etree

NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}
HEADING = re.compile(r"^(\d+)\.\s*(?=[А-ЯЁ])")
LETTERS = "ABCDEF"
CYRILLIC_LETTERS = str.maketrans("АВСЕ", "ABCE")
OPTION = re.compile(r"^([A-FАВСЕ])\s*\)\s*(.*)$")
SLOT = re.compile(r"^\[(\d+)\]\s*_*$")


def text(element):
    raw = "".join(element.xpath(".//w:t/text()", namespaces=NS))
    return " ".join(raw.replace("\u200b", "").split())


def read_document(filename):
    with ZipFile(filename) as archive:
        root = etree.fromstring(archive.read("word/document.xml"))
    body = root.find("w:body", NS)
    key_table = body.findall("w:tbl", NS)[-1]
    key = {}
    for row in key_table.findall("w:tr", NS)[1:]:
        cells = [text(cell) for cell in row.findall("w:tc", NS)]
        values = [cell for cell in cells if cell]
        assert len(values) == 4, values
        for number, solution in zip(values[::2], values[1::2]):
            assert int(number) not in key
            key[int(number)] = solution
    groups = {}
    number = None
    for block in body:
        if block is key_table:
            break
        paragraphs = [block] if block.tag.endswith("}p") else block.findall(".//w:p", NS)
        for para in paragraphs:
            line = text(para)
            start = HEADING.match(line)
            if start:
                number = int(start[1])
                assert number not in groups
                groups[number] = [line[start.end():]]
            elif number and line and line != "Правильные ответы":
                groups[number].append(line)
    assert set(groups) == set(key) == set(range(1, 201))
    return groups, key


def choice_lines(lines):
    options, extra = {}, []
    mark = None
    for line in lines:
        match = OPTION.fullmatch(line)
        if match:
            mark = match[1].translate(CYRILLIC_LETTERS)
            assert mark not in options, (mark, lines)
            options[mark] = match[2]
        elif mark and not options[mark]:
            options[mark] = line
            mark = None
        else:
            extra.append(line)
    assert options and all(options.values()), lines
    return options, extra


def matching_lines(lines):
    options, labels = {}, {}
    waiting = None
    for line in lines:
        if re.fullmatch("_+", line):
            continue
        slot = SLOT.fullmatch(line)
        mark = OPTION.fullmatch(line)
        if slot or mark:
            target = labels if slot else options
            key = int(slot[1]) if slot else mark[1].translate(CYRILLIC_LETTERS)
            assert key not in target and waiting is None, (key, lines)
            if mark and mark[2]:
                target[key] = mark[2]
            else:
                waiting = target, key
        else:
            assert waiting, lines
            waiting[0][waiting[1]] = line
            waiting = None
    assert not waiting and sorted(labels) == [1, 2, 3, 4] and len(options) == 4, lines
    return options, [labels[i] for i in sorted(labels)]


def exercise(number, lines, solution):
    question = {"n": number + 20, "s": lines[0]}
    if number >= 161:
        answer = re.fullmatch(r"\[1\]\s*(.*?)\s*\[2\]\s*(.+)", solution)
        assert answer and all(answer.groups()), (number, solution)
        prompt = "\n".join(lines[1:])
        prompt = re.sub(r"\s*(\[1\])\s*_+", r"\n\1 ______", prompt)
        prompt = re.sub(r"\[2\]\s*_+\s*", "[2] ______ ", prompt)
        assert "[1] ______" in prompt and "[2] ______" in prompt, (number, prompt)
        return {**question, "s": question["s"] + "\n" + prompt.strip(), "t": "text",
                "o": [], "a": [[answer[1]], [answer[2]]]}
    pairs = re.findall(r"(\d+)\s*[-–]\s*([A-FАВСЕ])", solution)
    if len(pairs)>1:
        options, labels = matching_lines(lines[1:])
        assert [int(slot) for slot, _ in pairs] == [1, 2, 3, 4], (number, solution)
        marks = sorted(options)
        order = [marks.index(letter.translate(CYRILLIC_LETTERS)) for _, letter in pairs]
        assert len(set(order)) == 4, (number, solution)
        return {**question, "t": "match", "l": labels, "o": [options[mark] for mark in marks], "a": order}
    options, extra = choice_lines(lines[1:])
    marks = sorted(options)
    assert marks == list(LETTERS[:len(marks)]), (number, options)
    answer = [pairs[0][1].translate(CYRILLIC_LETTERS)] if pairs else solution.translate(CYRILLIC_LETTERS).split()
    assert answer and len(answer) == len(set(answer)), (number, answer)
    assert set(answer).issubset(marks), (number, options, solution)
    chosen = [marks.index(letter) for letter in answer]
    question["s"] = "\n".join([question["s"], *extra])
    return {**question, "t": "single" if len(chosen) == 1 else "multi",
            "o": [options[mark] for mark in marks], "a": chosen[0] if len(chosen) == 1 else chosen}


if __name__ == "__main__":
    source, destination = map(Path, sys.argv[1:3])
    existing = json.loads(destination.read_text(encoding="utf-8"))[:20]
    assert [q["n"] for q in existing] == list(range(1, 21))
    questions, answer_key = read_document(source)
    imported = [exercise(i, questions[i], answer_key[i]) for i in range(1, 201)]
    destination.write_text(json.dumps(existing + imported, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Imported {len(imported)} exercises: {dict(Counter(q['t'] for q in imported))}")
