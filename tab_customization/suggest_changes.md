# Seedream 5.5 / 5.0 Pro dropdown rename plan — corrected revision

Prepared: 1 December 2026 (Asia/Shanghai)  
Repository: naseerkhan861/harson-pg  
Branch reviewed: temp-main  
Reviewed commit: ef509a703d6efb1e85918ba2b090ad60f3ecb3bf

**Revision 2 — corrected model version.** Your latest clarification and screenshot identify the Pro model as **Seedream5.0 pro版**, not 5.5 Pro. This revision replaces the mistaken Pro rule while preserving the working 5.5 base mapping. It supersedes the previous version of this guide. The original filename is retained so this updates the same document.

The appendix is an **incremental correction** for the latest reviewed temp-main, which already includes your earlier naming changes. Do not reapply the previous guide's initial patch.

## 1. Requested result

Use these exact display names, without a hyphen after CLImage:

| Original version label | New visible label |
| --- | --- |
| seadream 5.5 版, Seedream 5.5版, and approved spelling/spacing variants | **CLImage3.4** |
| seadraem 5.0 pro 版, Seedream 5.0 Pro版, and approved spelling/spacing variants | **CLImage3.5** |

Pro must retain its own identity. A 5.0 Pro label must never become CLImage3.4.

Apply the policy to the version dropdown in these nine panels:

| Main tab | Left tab | Dropdown to verify |
| --- | --- | --- |
| AI 服装 | AI商品主图（服装大片） | 版本 |
| AI 服装 | 服装主图裂变 | 版本 |
| AI 服装 | 服装主图姿势裂变 | 版本 |
| AI 服装 | 详情图裂变 | 版本 |
| AI 服装 | AI商品详情页 | 版本 |
| AI 服装 | 模特换衣（智能提示词） | 版本 |
| AI 服装 | 批量换衣 | 版本 |
| AI 电商 | AI商品主图（服装大片） | 版本 |
| AI 电商 | AI商品详情页 | 版本 |

Check both the open menu options and the selected value after the menu closes.

## 2. Findings in the current code

This is an embedded provider interface. Editing a Harson HTML title alone cannot update dynamically mounted provider dropdowns.

The current display pipeline is:

1. src/services/yibaiDisplayInjection.js injects alias data, resolver, configuration, and renderer into gateway-served module HTML.
2. public/harson-customization/image-tab-config.js approves label selectors and the clothing / e-commerce module keys.
3. public/harson-customization/image-tab-labels.js classifies the dropdown label and passes its original text to the resolver.
4. public/harson-customization/model-alias-resolver.js decides the display alias.
5. The existing renderer shows the alias through a shadow root. Provider-owned text nodes, dropdown data, and event handlers remain available to the provider.

The latest temp-main already includes the previous guide's 5.5 / 5.5 Pro rule. Its regular expression fixes the numeric version to 5.5 and makes the Pro token optional. Consequently Seedream5.0 pro版 matches neither branch of that rule and receives no dropdown alias. The screenshot shows this exact source label while CLImage3.4, CLImage4.0, and CLImage5.3 are already visible.

The existing image-2版 → CLImage4.0 and 全能图片2.1版 → CLImage5.3 mappings are working and remain intact.

A direct before/after check of the original and corrected resolver gives:

| Original label, in either module's version-dropdown context | Current reviewed branch | Corrected implementation |
| --- | --- | --- |
| Seedream5.0 pro版 | No alias; source label remains | CLImage3.5 |
| Seedream5.5版 | CLImage3.4 | CLImage3.4 |
| Seedream5.5Pro版 | CLImage3.5 under the mistaken rule | No new alias under the corrected rule |

The correction belongs in the shared dropdown helper used by all these panels. A global replacement of 5.5 with 5.0 would also damage the working base-model rule.

A separate rule for 图片创作 displays Seedream 5.5 as CLImage-3.4. The existing global mapping for the complete source Seedream 5.0 Pro is CLImage-3.3. Keep both policies intact outside the requested dropdown context. Within clothing/e-commerce version-dropdown only, the corrected helper takes priority and displays 5.0 Pro as CLImage3.5, including its optional-版 form.

### Selected value versus popup options

| State | Existing adapter selector / condition |
| --- | --- |
| Selected value | .IcbsSelect-header-select .q-field__native > span, inside an IcbsSelect whose header title is 版本 |
| Open menu option | .IcbsSelect-header-popup .IcbsSelect-header-popup-option-label |

Quasar can mount the menu under the document body, outside the form panel. The existing classifier handles that portal by checking the popup class and complete approved source label.

Both paths call resolveVersionDropdownLabel(). The renderer also uses this helper to recognize split/nested label text. Extending this shared function therefore covers these existing component shapes without one replacement per page.

**Scope detail:** the existing classifier scopes this policy by module and dropdown surface, not a hardcoded list of nine navigation paths. An identical approved model label in another 版本 dropdown in clothing or e-commerce will follow the same policy. Other main modules and non-dropdown surfaces do not receive this new rule. Verify the nine requested panels because the live provider can change component markup.

## 3. Matching policy

Keep the existing shared normalize() function. It applies NFKC normalization, collapses whitespace, trims it, and lowercases the result.

The new scoped matcher accepts:

| Variation | Example | Result |
| --- | --- | --- |
| Correct provider spelling | Seedream 5.5版 | CLImage3.4 |
| User-reported spelling | seadream 5.5 版 | CLImage3.4 |
| User-reported spelling | seadraem 5.0 pro 版 | CLImage3.5 |
| No separator spaces | Seedream5.0Pro版 | CLImage3.5 |
| Case differences | SEADREAM 5.0 PRO 版 | CLImage3.5 |
| Spaces around the decimal point | Seedream 5 . 5 版 | CLImage3.4 |
| Tabs, newlines, repeated or nonbreaking spaces between tokens | Seedream [whitespace] 5.5 [whitespace] 版 | CLImage3.4 |
| Fullwidth characters | Ｓｅｅｄｒｅａｍ　５．０　Ｐｒｏ　版 | CLImage3.5 |
| Same model without the optional Chinese suffix | Seedream 5.0 Pro | CLImage3.5 |

These are explicit variants, not fuzzy matching. The entire label must match.

Leave unsupported versions and qualifiers unchanged, for example:

- Seedream 5.5 Pro版 / Seedream5.5Pro版: remove the mistaken alias for this different version
- Seedream 5.0版 without Pro, Seedream 5.00 Pro版, and Seedream 5.01 Pro版

- Seedream 5.50版, Seedream 5.51版, Seedream 5.6版
- Seedream 5.0 Pro Max版, Seedream 5.0 Professional版, Seedream 5.5 Lite版
- Seedream 5.5版 高清
- Prompt sentences containing the name
- Existing aliases CLImage3.4 and CLImage3.5

A generic “contains 5.5” replacement could mislabel Pro, another version, or user content.

## 4. Exact code changes

| File | Change |
| --- | --- |
| public/harson-customization/model-alias-resolver.js | Replace the mistaken 5.5 Pro matcher with explicit 5.0 Pro and base-5.5 rules |
| public/harson-customization/image-tab-config.js | Advance the diagnostic release version |
| scripts/test-gateway-fixture.js | Update the matching hardcoded release-version assertion |
| tests/model-alias-resolver.test.cjs | Correct the previous Pro-version expectations and add version/scope regressions |

Only the first two affect production display behavior.

The existing renderer selectors and observer handle this component shape, including labels mounted after navigation or menu opening. No renderer edit is required in this patch.

Use the root public/harson-customization files: that is the directory the gateway serves. The similarly named files under tab_customization/ are an older standalone copy.

The global names.txt and generated alias data stay unchanged. This is a contextual display rule, so aliases:build is not needed.

### A. Update the shared helper

In public/harson-customization/model-alias-resolver.js, replace resolveVersionDropdownLabel() with this complete function:

~~~js
    // Full option labels only, scoped to clothing/e-commerce version fields.
    function resolveVersionDropdownLabel(sourceText, context) {
      if (context?.surface !== "version-dropdown" ||
          (context.module !== "clothing" && context.module !== "e-commerce")) {
        return null;
      }
      const key = normalize(sourceText);
      if (key === "image-2版") return "CLImage4.0";
      if (key === "全能图片2.1版" || key === "全能图片 2.1版") {
        return "CLImage5.3";
      }
      // Owner correction: 5.0 Pro -> CLImage3.5; base 5.5 -> CLImage3.4.
      // Match complete labels only, including approved spelling/spacing forms.
      if (/^(?:seedream|seadream|seadraem)\s*5\s*\.\s*0\s*pro\s*(?:版)?$/u.test(key)) {
        return "CLImage3.5";
      }
      if (/^(?:seedream|seadream|seadraem)\s*5\s*\.\s*5\s*(?:版)?$/u.test(key)) {
        return "CLImage3.4";
      }
      return null;
    }
~~~

Replace the complete old block rather than appending another rule after it. The old optional-Pro matcher must be removed so it cannot continue mapping 5.5 Pro to CLImage3.5.

Retain the module/surface guard. The two anchored expressions allow only 5.0 with Pro and 5.5 without Pro. Pro is required in the 5.0 rule; it is not allowed in the base 5.5 rule. Neither expression can match 5.00, 5.50, Professional, or Pro Max.

The helper runs before the global alias lookup. This gives the requested dropdown override without changing the global Seedream 5.0 Pro → CLImage-3.3 mapping used elsewhere. Do not edit names.txt to implement this correction.

### B. Advance the release marker

In image-tab-config.js, change the version to:

~~~js
version: "all-pages-19-clothing-seedream55-50pro",
~~~

Use the same string in the existing config-asset assertion in scripts/test-gateway-fixture.js.

This is a diagnostic marker. It does not automatically invalidate caches or replace an older gateway container.

### C. Correct the existing regression tests

The appendix updates the existing tests from the previous change. It tests the exact screenshot spelling Seedream5.0 pro版, the approved brand/spacing variants, and both module contexts. It also rejects 5.5 Pro, base 5.0, and nearby versions.

The earlier test expected Seedream 5.0 Pro to display CLImage-3.3 inside the clothing version-dropdown context. Update that expectation to CLImage3.5 for this context, and retain CLImage-3.3 assertions for the global / 图片创作 contexts.

## 5. Apply the complete patch

The appendix is the exact incremental correction tested against ef509a703d6efb1e85918ba2b090ad60f3ecb3bf, where your previous change is already present. Choose this patch or the manual edits above plus the appendix's test updates; do not apply both. If you have not installed the earlier change, use the complete function above and adapt the remaining edits to your checkout.

Start from a clean checkout of your latest temp-main. Review git status and preserve existing work. Create a dedicated branch:

~~~sh
git status --short
git switch -c fix/clothing-seedream50-pro-label-correction
~~~

Place this Markdown file in the repository root using its original filename, then extract its patch:

~~~sh
python3 - <<'PY'
from pathlib import Path

document = Path("Harson_Seedream_55_Clothing_Ecommerce_Rename_Plan.md")
text = document.read_text(encoding="utf-8")
marker = "<!-- BEGIN HARSON SEEDREAM50PRO CORRECTION PATCH -->\n~~~diff\n"
patch = text.split(marker, 1)[1].split("\n~~~", 1)[0]
Path("harson-seedream50-pro-correction.patch").write_text(patch + "\n", encoding="utf-8")
PY
git apply --check harson-seedream50-pro-correction.patch
git apply harson-seedream50-pro-correction.patch
~~~

If the check fails because your branch changed, apply the function and remaining edits by inspection. Do not force the patch or reset unrelated code. If a newer release marker already exists, choose a new marker and update its matching fixture assertion.

Run these checks from the repository root:

~~~sh
git diff --check
git diff --stat
node --check public/harson-customization/model-alias-resolver.js
node --check public/harson-customization/image-tab-config.js
node --test tests/model-alias-resolver.test.cjs tests/model-alias-generator.test.cjs tests/image-tab-injection.test.cjs
npm run aliases:check
~~~

Review and commit the four intended source/test files. The downloaded guide and extracted patch need not be included in the implementation commit.

## 6. Verification completed for this guide

The corrected implementation was tested in a separate local checkout of the latest reviewed commit. The original and corrected resolver were also compared directly for the screenshot label in both clothing and e-commerce.

| Check | Result |
| --- | --- |
| Resolver, alias-generator, and injection suites | **51 tests passed, 0 failed** |
| Spelling, case, whitespace, NFKC/fullwidth variations | Passed through the helper and shared resolver |
| Base 5.5 versus corrected 5.0 Pro | CLImage3.4 / CLImage3.5, respectively |
| Exact screenshot label Seedream5.0 pro版 | No alias before; CLImage3.5 after, in both modules |
| Incorrect 5.5 Pro rule | Removed; regression checks reject this source |
| Unknown versions, unsupported qualifiers, prompt-like strings | Rejected by the new rule |
| Other modules and non-dropdown surfaces | New rule does not apply |
| Existing image-2版 / 全能图片2.1版 mappings | Preserved |
| Existing 图片创作 Seedream 5.5 → CLImage-3.4 | Preserved |
| Existing global / 图片创作 Seedream 5.0 Pro → CLImage-3.3 | Preserved |
| Generated alias data | Current; hash stays d6d2433bff2c |
| Syntax and patch whitespace | Passed |
| Live nine-panel UI | **Not verified in this request; follow section 7** |

The attached screenshot was inspected. These results verify code behavior and trace the existing selected-value / popup-option adapter; no live login or nine-panel browser walkthrough was performed in this revision. Complete section 7 after deployment.

The full gateway network fixture was not rerun for this label-only patch. Its existing version-string assertion was updated to agree with the config marker.

## 7. UI verification checklist

For every row in section 1, verify in staging:

1. Open the main tab, then the specified left tab.
2. Reach its version dropdown, including any required preliminary screen.
3. Open the menu. Where offered, 5.5 must show CLImage3.4 and 5.0 Pro must show CLImage3.5.
4. Select 5.5, close and reopen the menu: the selected value remains CLImage3.4.
5. Select the original Seedream5.0 pro版 option, close and reopen the menu: the selected value must be CLImage3.5. Do not select a different 5.5 Pro option as a substitute.
6. Switch left tabs and return; check dynamically mounted/reused labels again.
7. Confirm other version options retain their expected labels, including CLImage4.0, CLImage5.3, and 高级版 where available.
8. Confirm normal opening/selection behavior and no new label-adapter exception in the console.

Rename only options the provider already offers. Do not add unsupported model options to a panel.

Comparison checks:

- 图片创作 retains its existing hyphenated CLImage-3.4 policy for 5.5 and CLImage-3.3 policy for the original Seedream 5.0 Pro label.
- If a separate 5.5 Pro option appears, it must no longer inherit this corrected 5.0 Pro alias.
- Prompt text containing “Seedream 5.0 Pro版” remains unchanged.
- History and case data remain unchanged by this request.
- The selected provider model ID and option value remain identical to their original values. Compare existing component state or staging request data where accessible.

No paid generation is required to verify these display labels.

### Browser diagnostics

In DevTools select the relevant ai.harson-base.com iframe context, then run:

~~~js
window.HarsonImageLabels?.status()
~~~

Expected fields include:

~~~js
{
  version: "all-pages-19-clothing-seedream55-50pro",
  module: "clothing", // or "e-commerce"
  enabled: true,
  active: true
}
~~~

Check the resolver directly:

~~~js
window.HarsonModelAliasResolver.resolveDisplayName(
  "seadraem 5.0 pro 版",
  { module: "clothing", surface: "version-dropdown" }
)
// "CLImage3.5"
~~~

An element's light-DOM textContent can still contain the original name. This is expected: the existing renderer preserves source text and displays its alias in the shadow root.

If the resolver works but the visible label does not, inspect that label's actual selector. Add a narrow selector/classifier only if the provider changed its component markup. Avoid replacing the whole page or its payloads.

The current dumpUnmatched() lookup does not supply this clothing/e-commerce dropdown context, so it is not conclusive for this scoped rule.

## 8. Deployment

The embedded UI loads these assets from the gateway service. Rebuilding only app can leave the old resolver running.

After copying or pulling your reviewed implementation into the server deployment directory:

~~~sh
docker compose --profile gateway up -d --build --no-deps --force-recreate gateway
docker compose --profile gateway ps gateway
~~~

This patch requires the gateway's new assets. If your normal release process rebuilds both app and gateway, keep that process.

Check the running configuration marker:

~~~sh
docker exec harson-pg-gateway node -e 'console.log(require("/app/public/harson-customization/image-tab-config.js").version)'
~~~

Expected: all-pages-19-clothing-seedream55-50pro.

Compare your source assets with the publicly served files:

~~~sh
curl -fsS https://ai.harson-base.com/__harson_custom/image-tab-1/model-alias-resolver.js -o /tmp/harson-seedream50pro-resolver.js
cmp public/harson-customization/model-alias-resolver.js /tmp/harson-seedream50pro-resolver.js
curl -fsS https://ai.harson-base.com/__harson_custom/image-tab-1/image-tab-config.js -o /tmp/harson-seedream50pro-config.js
cmp public/harson-customization/image-tab-config.js /tmp/harson-seedream50pro-config.js
~~~

Empty cmp output with exit code 0 means the bytes match. Differences point to old source, an old container, another gateway instance, or an intervening cache.

Open a fresh workspace/iframe and repeat section 7. Refreshing the browser alone cannot update code inside an old container.

Injection must already be enabled and the frame module must be clothing or e-commerce. If status() is undefined, check the iframe origin, injection, and feature configuration first.

## 9. Application safety and rollback

Keep the implementation boundaries used by this patch:

- Change display aliases only; preserve provider model IDs, hidden values, option values, API endpoints, payloads, and saved records.
- Reuse the existing renderer; preserve provider-owned DOM text and event handlers.
- Keep base and Pro distinct using complete-label matching.
- Authentication, cookies, gateway route policy, upload, pricing, and generation logic do not need edits for this rename.
- Preserve the earlier IP/session-recovery fix and unrelated branch work.

To roll back, revert only your dedicated label-change commit, rebuild/recreate the gateway with the same command, and reload the workspace. No database migration or data rollback is required.

## Appendix: tested incremental correction

<!-- BEGIN HARSON SEEDREAM50PRO CORRECTION PATCH -->
~~~diff
diff --git a/public/harson-customization/image-tab-config.js b/public/harson-customization/image-tab-config.js
index b384033..a7505a9 100644
--- a/public/harson-customization/image-tab-config.js
+++ b/public/harson-customization/image-tab-config.js
@@ -18,7 +18,7 @@
   //     these header containers; the renderer aggregates a container's full
   //     text when it is exactly a known label.
   const config = Object.freeze({
-    version: "all-pages-18-clothing-seedream55-55pro",
+    version: "all-pages-19-clothing-seedream55-50pro",
     expectedOrigin: "https://ai.harson-base.com",
     // Applied inside every YiBai module frame served by the gateway.
     modules: Object.freeze([
diff --git a/public/harson-customization/model-alias-resolver.js b/public/harson-customization/model-alias-resolver.js
index 30960b7..c59a3f4 100644
--- a/public/harson-customization/model-alias-resolver.js
+++ b/public/harson-customization/model-alias-resolver.js
@@ -233,10 +233,14 @@
       if (key === "全能图片2.1版" || key === "全能图片 2.1版") {
         return "CLImage5.3";
       }
-      // Complete Seedream 5.5 version labels only. Accept the owner's
-      // reported spellings and spacing variants; keep Pro distinct.
-      const seedream55 = /^(?:seedream|seadream|seadraem)\s*5\s*\.\s*5\s*(pro)?\s*(?:版)?$/u.exec(key);
-      if (seedream55) return seedream55[1] ? "CLImage3.5" : "CLImage3.4";
+      // Owner correction: 5.0 Pro -> CLImage3.5; base 5.5 -> CLImage3.4.
+      // Match complete labels only, including approved spelling/spacing forms.
+      if (/^(?:seedream|seadream|seadraem)\s*5\s*\.\s*0\s*pro\s*(?:版)?$/u.test(key)) {
+        return "CLImage3.5";
+      }
+      if (/^(?:seedream|seadream|seadraem)\s*5\s*\.\s*5\s*(?:版)?$/u.test(key)) {
+        return "CLImage3.4";
+      }
       return null;
     }
 
diff --git a/scripts/test-gateway-fixture.js b/scripts/test-gateway-fixture.js
index 3326a8f..0ff8297 100644
--- a/scripts/test-gateway-fixture.js
+++ b/scripts/test-gateway-fixture.js
@@ -696,7 +696,7 @@ async function main() {
         configAsset.body
           .toString()
           .includes(
-            "all-pages-18-clothing-seedream55-55pro"
+            "all-pages-19-clothing-seedream55-50pro"
           )
     );
 
diff --git a/tests/model-alias-resolver.test.cjs b/tests/model-alias-resolver.test.cjs
index e8282d4..2fc0483 100644
--- a/tests/model-alias-resolver.test.cjs
+++ b/tests/model-alias-resolver.test.cjs
@@ -14,7 +14,7 @@ const resolver = require(
 
 const resolve = resolver.resolveDisplayName;
 
-test("clothing/e-commerce 5.5 dropdown labels handle spelling and spacing without merging Pro", () => {
+test("clothing/e-commerce dropdowns map base 5.5 and corrected 5.0 Pro with spelling/spacing variants", () => {
   const labels = [
     ["seadream 5.5 版", "CLImage3.4"],
     ["Seedream5.5版", "CLImage3.4"],
@@ -23,11 +23,14 @@ test("clothing/e-commerce 5.5 dropdown labels handle spelling and spacing withou
     ["Ｓｅｅｄｒｅａｍ　５．５　版", "CLImage3.4"],
     ["Seedream\u00a05.5\u00a0版", "CLImage3.4"],
     ["Seedream 5.5", "CLImage3.4"],
-    ["seadraem 5.5 pro 版", "CLImage3.5"],
-    ["Seedream5.5Pro版", "CLImage3.5"],
-    ["SEADREAM 5 . 5 PRO 版", "CLImage3.5"],
-    ["Ｓｅｅｄｒｅａｍ　５．５　Ｐｒｏ　版", "CLImage3.5"],
-    ["Seedream 5.5 Pro", "CLImage3.5"]
+    ["Seedream5.0 pro版", "CLImage3.5"],
+    ["seadraem 5.0 pro 版", "CLImage3.5"],
+    ["seadream5.0pro版", "CLImage3.5"],
+    ["Seedream5.0Pro版", "CLImage3.5"],
+    ["SEADREAM 5 . 0 PRO 版", "CLImage3.5"],
+    ["Ｓｅｅｄｒｅａｍ　５．０　Ｐｒｏ　版", "CLImage3.5"],
+    ["Seedream\u00a05.0\u00a0Pro\u00a0版", "CLImage3.5"],
+    ["Seedream 5.0 Pro", "CLImage3.5"]
   ];
   for (const module of ["clothing", "e-commerce"]) {
     const context = { module, surface: "version-dropdown" };
@@ -38,15 +41,24 @@ test("clothing/e-commerce 5.5 dropdown labels handle spelling and spacing withou
   }
 });
 
-test("5.5 dropdown aliases reject unrelated fields, versions, prompts and alias input", () => {
+test("corrected dropdown rules reject 5.5 Pro and preserve other modules and existing aliases", () => {
   const context = { module: "clothing", surface: "version-dropdown" };
   for (const source of [
     "Seedream 5.50版", "Seedream 5.51版", "Seedream 5.6版",
+    "Seedream 5.5 Pro版", "Seedream5.5Pro版", "Seedream 5.5 Pro",
+    "Seedream 5.0版", "Seedream 5.0", "Seedream 5.00 Pro版",
+    "Seedream 5.01 Pro版", "Seedream 5.0 Pro Max版",
+    "Seedream 5.0 Professional版", "Seedream 5.0 Proxy版",
     "Seedream 5.5 Pro Max版", "Seedream 5.5 Professional版",
     "Seedream 5.5 Proxy版", "Seedream 5.5 Lite版",
     "Seedream 5.5版 高清", "使用Seedream 5.5版生成图片",
+    "使用Seedream5.0 pro版生成图片", "Seedream5.0 pro版 高清",
     "CLImage3.4", "CLImage3.5", "CLImage-3.4", "CLImage-3.5"
-  ]) assert.equal(resolve(source, context), null, source);
+  ]) {
+    for (const module of ["clothing", "e-commerce"]) {
+      assert.equal(resolve(source, { ...context, module }), null, `${module}: ${source}`);
+    }
+  }
   for (const scope of [undefined, {},
     { module: "clothing", surface: "history" },
     { module: "e-commerce", surface: "image-model-label" },
@@ -55,11 +67,16 @@ test("5.5 dropdown aliases reject unrelated fields, versions, prompts and alias
     { module: "video-generator", surface: "version-dropdown" }
   ]) {
     assert.equal(resolve("Seedream 5.5版", scope), null);
-    assert.equal(resolve("Seedream 5.5 Pro版", scope), null);
+    assert.equal(resolve("Seedream5.0 pro版", scope), null);
+    assert.equal(resolver.resolveVersionDropdownLabel("Seedream 5.0 Pro", scope), null);
   }
   assert.equal(resolve("image-2版", context), "CLImage4.0");
   assert.equal(resolve("全能图片2.1版", context), "CLImage5.3");
-  assert.equal(resolve("Seedream 5.0 Pro", context), "CLImage-3.3");
+  assert.equal(resolve("Seedream 5.0 Pro", context), "CLImage3.5");
+  assert.equal(resolve("Seedream 5.0 Pro"), "CLImage-3.3");
+  assert.equal(resolve("Seedream 5.0 Pro", {
+    module: "image-generator", surface: "image-model-label"
+  }), "CLImage-3.3");
   assert.equal(resolve("Seedream 5.5", {
     module: "image-generator", surface: "image-model-label"
   }), "CLImage-3.4");
~~~
<!-- END HARSON SEEDREAM50PRO CORRECTION PATCH -->
