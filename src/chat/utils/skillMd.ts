/**
 * Reads and writes skills as SKILL.md: Markdown instructions with a YAML
 * header ("frontmatter") for name and description. Only these two fields are
 * understood, so a small reader is enough and no YAML library is needed.
 */
import type { Skill } from "../context/types";
import { normalizeSkillName } from "./skills";

export type SkillContent = Omit<Skill, "id">;

const FRONTMATTER_FENCE = /^---\s*$/;
const FIELD_NAME = /^[A-Za-z][\w-]*$/;
/** Start of a multi-line text: ">" joins the lines, "|" keeps them. */
const BLOCK_START = /^([>|])[+\-\d]*\s*(?:#|$)/;
const DOUBLE_QUOTED = /^"(?:[^"\\]|\\.)*"/;
const SINGLE_QUOTED = /^'((?:[^']|'')*)'/;

interface RawField {
  /** Text behind the colon. */
  value: string;
  /** Indented or empty lines below, which belong to the same field. */
  lines: string[];
}

function splitFrontmatter(text: string): { header: string[]; body: string } {
  const lines = text
    .replace(/^\uFEFF/, "")
    .replace(/\r\n?/g, "\n")
    .split("\n");
  const end = FRONTMATTER_FENCE.test(lines[0])
    ? lines.findIndex(
        (line, index) => index > 0 && FRONTMATTER_FENCE.test(line),
      )
    : -1;
  // Without a closed header the file is plain Markdown; "---" is then a rule.
  return end === -1
    ? { header: [], body: lines.join("\n") }
    : { header: lines.slice(1, end), body: lines.slice(end + 1).join("\n") };
}

/** Reads a field at the start of a line, e.g. "name: apa". */
function parseField(line: string): { name: string; value: string } | undefined {
  const colon = line.indexOf(":");
  if (colon === -1) return undefined;
  const name = line.slice(0, colon);
  const value = line.slice(colon + 1);
  // YAML needs a space after the colon: "name:apa" is plain text.
  if (!FIELD_NAME.test(name) || /^\S/.test(value)) return undefined;
  return { name: name.toLowerCase(), value: value.trim() };
}

function readFields(header: string[]): Map<string, RawField> {
  const fields = new Map<string, RawField>();
  let current: RawField | undefined;
  for (const line of header) {
    const field = parseField(line);
    if (field) {
      current = { value: field.value, lines: [] };
      fields.set(field.name, current);
    } else if (line.trim() === "" || /^\s/.test(line)) {
      current?.lines.push(line);
    } else {
      // Comments and lists at the start of a line belong to no field.
      current = undefined;
    }
  }
  return fields;
}

/** Removes the common indentation of a multi-line text. */
function dedent(lines: string[]): string[] {
  const indents = lines
    .filter((line) => line.trim() !== "")
    .map((line) => line.search(/\S/));
  const indent = indents.length > 0 ? Math.min(...indents) : 0;
  return lines.map((line) => line.slice(indent).trimEnd());
}

/** Joins lines with spaces; an empty line becomes a line break. */
function foldLines(lines: string[]): string {
  return lines
    .join("\n")
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.replaceAll("\n", " ").trim())
    .join("\n")
    .trim();
}

function unescapeDoubleQuoted(quoted: string): string {
  try {
    // YAML's double quotes allow the same common escapes as JSON.
    return JSON.parse(quoted) as string;
  } catch {
    return quoted.slice(1, -1);
  }
}

function readText(field: RawField | undefined): string {
  if (!field) return "";
  const block = BLOCK_START.exec(field.value);
  if (block) {
    const lines = dedent(field.lines);
    return block[1] === ">" ? foldLines(lines) : lines.join("\n").trim();
  }

  const text = foldLines([
    field.value,
    ...field.lines.map((line) => line.trim()),
  ]);
  const doubleQuoted = DOUBLE_QUOTED.exec(text);
  if (doubleQuoted) return unescapeDoubleQuoted(doubleQuoted[0]).trim();
  const singleQuoted = SINGLE_QUOTED.exec(text);
  if (singleQuoted) return singleQuoted[1].replaceAll("''", "'").trim();
  // Unquoted text ends where a comment starts.
  return text.replace(/(?:^|\s)#.*$/s, "").trim();
}

/**
 * Reads a SKILL.md file. Files without a header are accepted as plain
 * instructions; missing fields stay empty for the user to fill in.
 */
export function parseSkillMd(text: string, fallbackName = ""): SkillContent {
  const { header, body } = splitFrontmatter(text);
  const fields = readFields(header);
  return {
    name:
      normalizeSkillName(readText(fields.get("name"))) ||
      normalizeSkillName(fallbackName),
    description: readText(fields.get("description")),
    instructions: body.trim(),
  };
}

/** Writes a skill as SKILL.md. Quoting keeps colons and line breaks intact. */
export function serializeSkillMd(skill: SkillContent): string {
  return [
    "---",
    `name: ${JSON.stringify(skill.name)}`,
    `description: ${JSON.stringify(skill.description)}`,
    "---",
    "",
    skill.instructions.trim(),
    "",
  ].join("\n");
}
