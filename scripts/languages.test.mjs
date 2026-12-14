import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";

const script=readFileSync(new URL("../public/languages.js",import.meta.url),"utf8");
test("all language rows have three translations",()=>{
  for (const block of script.matchAll(/add\(`([^`]+)`\)/g)) {
    for (const line of block[1].split("\n")) assert.equal(line.split("|").filter(Boolean).length,4,line);
  }
});
test("saved languages localize routes and traffic while keeping proper names",()=>{
  for (const language of ["ms","ta","zh-Hans","en"]) {
    const translate = runInNewContext(script+"\ntranslateUI",{
      $:()=>({}),localStorage:{getItem:()=>language},
      document:{documentElement:{},body:{}},
      MutationObserver:class {observe(){} disconnect(){}}
    });
    for (const label of ["MRT only","Heavy Traffic","Find routes","Departure alerts"])
      assert.equal(translate(label)===label,language==="en");
    assert.equal(translate("Bishan Stn"),"Bishan Stn");
    assert.match(translate("Walk 15 min"),/15/);
  }
});