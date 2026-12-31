import { expect, test } from "@playwright/test";
import { PREVIEW } from "../preview";

/* /projects/ironwright/app/ only answers on the preview host. A link to it from
   coconutlabs.org would be a dead one. */
for (const path of ["/", "/projects", "/projects/ironwright", "/projects/ironwright/demo"]) {
  test(`${path} ${PREVIEW ? "links to" : "does not mention"} the running Ironwright`, async ({ page }) => {
    await page.goto(path);
    const links = page.locator('a[href^="/projects/ironwright/app"]');
    if (PREVIEW) await expect(links.first()).toHaveAttribute("href", "/projects/ironwright/app/");
    else await expect(links).toHaveCount(0);
  });
}
