import { expect, type Locator, test } from "@playwright/test";
import {
  mockLayoutApi,
  signInFixture,
} from "../../../../tests/e2e/layout.fixtures";

test("subscription resource pages hydrate after restoring a saved language", async ({
  page,
  baseURL,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await mockLayoutApi(page);
  await signInFixture(page, baseURL!, "zh-CN");

  for (const [path, heading] of [
    ["/dashboard/subscribe/rule-sets", "规则集"],
    ["/dashboard/subscribe/proxy-groups", "代理分组"],
  ] as const) {
    await page.goto(path);
    await expect(page.locator("html")).toHaveAttribute("lang", "zh-CN");
    await expect(
      page.getByRole("heading", { name: heading, level: 2 })
    ).toBeVisible();
  }

  expect(errors).toEqual([]);
});

test("subscription resource page titles match the existing subscription headings", async ({
  page,
  baseURL,
}) => {
  await mockLayoutApi(page);
  await signInFixture(page, baseURL!);
  const headingStyle = async (heading: Locator) =>
    heading.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        fontSize: style.fontSize,
        fontWeight: style.fontWeight,
        lineHeight: style.lineHeight,
      };
    });

  await page.goto("/dashboard/subscribe");
  const subscriptionHeading = page.getByRole("heading", {
    name: "Subscription Configuration",
    level: 2,
  });
  await expect(subscriptionHeading).toBeVisible();
  const reference = await headingStyle(subscriptionHeading);
  expect(
    await headingStyle(
      page.getByRole("heading", { name: "Client Management", level: 2 })
    )
  ).toEqual(reference);

  const resourcePages = [
    ["/dashboard/subscribe/rule-sets", "Rule sets"],
    ["/dashboard/subscribe/proxy-groups", "Proxy groups"],
  ] as const;
  for (const [path, name] of resourcePages) {
    await page.goto(path);
    const heading = page.getByRole("heading", { name, level: 2 });
    await expect(heading).toBeVisible();
    expect(await headingStyle(heading)).toEqual(reference);
  }
});
