/* eslint-disable @typescript-eslint/no-explicit-any */
import { JSONPath } from "jsonpath-plus";
import { describe, expect, it } from "vitest";

import { InitialConfiguration } from "@/core/data/initial-configuration";
import { enforcePolicy } from "@/utils/privacy.util";

// Every selector the bundled modules produce must resolve without script
// evaluation (ADR 0052) and let masking reach each collected value.

const MASK = "secret";
const VALUES: Record<string, unknown> = {
  text: `${MASK} café note`,
  url: `https://shop.example.test/${MASK}/caf%C3%A9?q=${MASK}&page=2`,
  time: 1700000000123,
  id: "user-42",
  timeString: "2024-01-02T03:04:05Z",
  userInfo: "user info",
  userAttr: "user attr",
};
const value = (type: string) => (type in VALUES ? VALUES[type] : `${type}`);

type Schem = { jpath: string; type: string };
type Case = { name: string; out: Record<string, any>; schems: Schem[] };

/** Builds the message data the content script sends for one collector. */
function contentCase(name: string, collector: any): Case {
  // Mirrors the selector and data shape in src/core/scripts/content.script.ts.
  const out: Record<string, any> = {};
  const schems: Schem[] = [];
  for (const obj of collector.objects) {
    if (obj.name) {
      out[obj.name] ??= [];
      for (const prop of obj.properties) {
        schems.push({
          jpath: `$.${obj.name}[*].${prop.name}`,
          type: prop.type,
        });
        if (obj.index_name) {
          schems.push({
            jpath: `$.${obj.name}[*].${obj.index_name}`,
            type: "text",
          });
        }
      }
      // A full item, an item with some values missing, and an empty one.
      const full: Record<string, any> = {};
      const partial: Record<string, any> = {};
      obj.properties.forEach((prop: any, i: number) => {
        full[prop.name] = value(prop.type);
        if (i % 2) partial[prop.name] = value(prop.type);
      });
      for (const item of [full, partial, {}]) {
        if (obj.index_name) item[obj.index_name] = out[obj.name].length + 1;
        if (Object.keys(item).length > 0) out[obj.name].push(item);
      }
    } else {
      for (const prop of obj.properties) {
        schems.push({ jpath: `$.${prop.name}`, type: prop.type });
        out[prop.name] = value(prop.type);
      }
    }
  }
  return { name, out, schems };
}

/** Builds the message data the browsing handler sends for one pattern. */
function browsingCase(name: string, pattern: any): Case {
  const out: Record<string, any> = {};
  for (const schem of pattern.schems as Schem[]) {
    out[schem.jpath.replace(/^\$\./, "")] = value(schem.type);
  }
  return { name, out, schems: pattern.schems };
}

function bundledCases(): Case[] {
  const cases: Case[] = [];
  (function walk(node: any, path: string) {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node.objects)) {
      cases.push(contentCase(`${path} ${node.name}`, node));
    }
    if (Array.isArray(node.schems)) {
      cases.push(browsingCase(`${path} pattern`, node));
    }
    for (const [key, child] of Object.entries(node)) {
      walk(child, path ? `${path}/${key}` : key);
    }
  })(InitialConfiguration.modules, "");
  return cases;
}

/** Resolves `$.name` and `[*]` steps without JSONPath, as a reference. */
function referencePointers(jpath: string, json: any): string[] {
  const steps = jpath.slice(1).match(/\[\*\]|\.[^.[]+/g) ?? [];
  // Any other syntax needs its own review before a module may use it.
  expect(steps.join(""), `unsupported selector ${jpath}`).toBe(jpath.slice(1));

  const escape = (key: string) => key.replace(/~/g, "~0").replace(/\//g, "~1");
  let nodes = [{ node: json, pointer: "" }];
  for (const step of steps) {
    nodes = nodes.flatMap(({ node, pointer }) => {
      if (!node || typeof node !== "object") return [];
      const keys = step === "[*]" ? Object.keys(node) : [step.slice(1)];
      return keys
        .filter((key) => key in node)
        .map((key) => ({
          node: node[key],
          pointer: `${pointer}/${escape(key)}`,
        }));
    });
  }
  return nodes.map(({ pointer }) => pointer);
}

function message(data: Case, privacyLevel: number): any {
  return {
    header: {
      id: "message-1",
      function: "content",
      collector: "probe",
      module: "probe",
      category: "probe",
      privacyLevel,
      anonymityLevel: 0,
      createdAt: 0,
    },
    data: structuredClone({ out: data.out, schems: data.schems }),
  };
}

const cases = bundledCases();

describe("bundled collector selectors", () => {
  it("covers every content collector and browsing pattern", () => {
    expect(cases.filter((c) => !c.name.endsWith(" pattern")).length).toBe(159);
    expect(cases.filter((c) => c.name.endsWith(" pattern")).length).toBe(22);
  });

  it.each(cases)("$name resolves each selector", (data) => {
    for (const { jpath } of data.schems) {
      const pointers = JSONPath({
        path: jpath,
        json: data.out,
        resultType: "pointer",
        eval: false,
      }) as string[] | undefined;
      expect(pointers ?? [], jpath).toEqual(referencePointers(jpath, data.out));
    }
  });

  it.each(cases)("$name masks the protected word at every level", (data) => {
    for (const level of [0, 1, 2, 3]) {
      const masked = enforcePolicy(message(data, level), [MASK]);
      expect(
        JSON.stringify(masked.data),
        `privacy level ${level}`,
      ).not.toContain(MASK);
    }
  });
});
