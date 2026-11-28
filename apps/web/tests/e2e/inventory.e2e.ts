import { randomUUID } from "node:crypto";

import { expect, test } from "@playwright/test";
import type { BrowserContext } from "@playwright/test";

import { login } from "../support/api.ts";
import { e2eBaseURL } from "../support/server.ts";

const uniqueSuffix = () => randomUUID().slice(0, 8).toUpperCase();

const addSessionCookie = async (context: BrowserContext, cookie: string) => {
  const cookies = cookie.split("; ").map((pair) => {
    const separator = pair.indexOf("=");

    return {
      name: pair.slice(0, separator),
      url: e2eBaseURL,
      value: pair.slice(separator + 1),
    };
  });

  await context.addCookies(cookies);
};

test("普通用户可只读查看物品库存", async ({ context, page }) => {
  const tag = uniqueSuffix();
  const admin = await login();

  const team = await admin.client.teams.create({
    code: `INV${tag}`,
    name: `库存查看科室 ${tag}`,
  });

  const matter = await admin.client.matters.create({
    name: `库存查看事项 ${tag}`,
    teamId: team.id,
  });

  const item = await admin.client.items.create({
    matterId: matter.id,
    minStock: 5,
    name: "只读库存测试物品",
    spec: `规格${tag}`,
    stock: 12,
    unit: "个",
  });

  const username = `inv${tag}`;
  const memberPassword = "Read@1234";
  await admin.client.users.create({
    name: "库存查看员",
    password: memberPassword,
    role: "member",
    teamId: team.id,
    username,
  });

  const member = await login(username, memberPassword);
  await addSessionCookie(context, member.cookie);
  await page.goto("/inventory", { waitUntil: "networkidle" });

  await expect(page.getByRole("heading", { name: "物品库存" })).toBeVisible();
  await expect(page.getByRole("table").getByText(item.name)).toBeVisible();
  await expect(
    page.getByRole("row", { name: new RegExp(item.name, "u") })
  ).toContainText("12");
  await expect(page.getByRole("button", { name: "新建物品" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "物资调拨" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "物品库存" })).toBeVisible();
});
