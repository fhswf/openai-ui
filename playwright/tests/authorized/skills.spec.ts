import { test, expect } from "../baseFixtures";
import type { Page } from "@playwright/test";
import {
  APP_READY_TIMEOUT,
  acceptTermsIfVisible,
  mockUserEndpoint,
} from "../testHelpers";

test.skip(
  ({ isMobile }) => isMobile,
  "Tests depend on the desktop settings layout",
);

const INSTRUCTIONS = "Zitiere immer nach APA 7.";

interface ResponsesRequest {
  input: { role?: string; content?: string; type?: string; output?: string }[];
  tools: { name?: string }[];
  previous_response_id?: string;
}

/** The model loads the skill once and answers every other request with text. */
async function mockSkillResponses(page: Page) {
  const requests: ResponsesRequest[] = [];

  await page.route("**/v1/responses", async (route) => {
    const request = route.request().postDataJSON() as ResponsesRequest;
    requests.push(request);
    const id = `resp_mock_${requests.length}`;
    const isFirst = requests.length === 1;
    const call = {
      id: "fc_item_skill",
      type: "function_call",
      call_id: "call_skill",
      name: "load_skill",
      arguments: '{"name":"zitieren-nach-apa"}',
      status: "completed",
    };
    const events = [
      { type: "response.created", response: { id } },
      ...(isFirst
        ? [
            { type: "response.output_item.added", output_index: 0, item: call },
            { type: "response.output_item.done", output_index: 0, item: call },
          ]
        : [
            {
              type: "response.output_text.delta",
              delta: `Antwort ${requests.length}`,
            },
          ]),
      {
        type: "response.completed",
        response: {
          id,
          usage: { total_tokens: 2, input_tokens: 1, output_tokens: 1 },
        },
      },
    ];
    await route.fulfill({
      status: 200,
      contentType: "text/event-stream",
      body: events
        .map((event) => `data: ${JSON.stringify(event)}\n\n`)
        .join(""),
    });
  });

  return requests;
}

async function sendMessage(page: Page, text: string) {
  await page.getByTestId("ChatTextArea").fill(text);
  await page.getByTestId("SendMessageBtn").click();
}

/** Creates the GPT "Schreibhilfe" and, from its editor, a skill for it. */
async function createGptWithSkill(page: Page) {
  await page.getByTestId("OpenConfigBtn").click();
  await page.getByTestId("settings-nav-gpts").click();
  await page.getByTestId("CustomGptAddBtn").click();
  const dialog = page.getByTestId("settings-dialog");
  await dialog.getByLabel("Name", { exact: true }).fill("Schreibhilfe");
  await page.getByTestId("GptSkillsSwitch").click();
  await page.getByTestId("GptSkillAddBtn").click();
  await page.getByTestId("SkillNameInput").fill("Zitieren nach APA");
  await expect(page.getByTestId("SkillNameInput")).toHaveValue(
    "zitieren-nach-apa",
  );
  await page.getByTestId("SkillDescriptionInput").fill("Wenn zitiert wird");
  await page.getByTestId("SkillInstructionsInput").fill(INSTRUCTIONS);
  await page.getByTestId("SettingsCloseBtn").click();
  await expect(dialog).toBeHidden();
}

test.describe("Skills in custom GPTs", () => {
  test.beforeEach(async ({ page }) => {
    await mockUserEndpoint(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await acceptTermsIfVisible(page);
    await expect(page.getByTestId("OpenConfigBtn")).toBeVisible({
      timeout: APP_READY_TIMEOUT,
    });
  });

  test("creates a skill for a GPT and keeps it active in the chat", async ({
    page,
  }) => {
    const requests = await mockSkillResponses(page);

    await createGptWithSkill(page);

    // Chat with the GPT.
    await page
      .getByTestId("ChatHeader")
      .getByRole("button", { name: /Neuer Chat|New chat/i })
      .click();
    await page.getByRole("menuitem", { name: "Schreibhilfe" }).click();
    await sendMessage(page, "Zitiere dieses Buch");
    await expect(page.getByText("Antwort 2")).toBeVisible();

    // At first the model only gets the catalog, then what it asked for.
    const systemPrompt = requests[0].input[0].content;
    expect(systemPrompt).toContain("zitieren-nach-apa: Wenn zitiert wird");
    expect(systemPrompt).not.toContain(INSTRUCTIONS);
    expect(requests[0].tools.map((tool) => tool.name)).toContain("load_skill");
    expect(requests[1].previous_response_id).toBe("resp_mock_1");
    expect(requests[1].input).toEqual([
      {
        type: "function_call_output",
        call_id: "call_skill",
        output: INSTRUCTIONS,
      },
    ]);

    // The follow-up question carries the instructions without loading again.
    await sendMessage(page, "Mach es kürzer");
    await expect(page.getByText("Antwort 3")).toBeVisible();
    expect(requests).toHaveLength(3);
    expect(requests[2].input[0].content).toContain(INSTRUCTIONS);
    expect(requests[2].tools.map((tool) => tool.name)).not.toContain(
      "load_skill",
    );

    // Both answers show the skill: loaded first, then still active.
    const activities = page.getByTestId("tool-usage-disclosure");
    await activities.nth(0).locator("summary").click();
    await expect(page.getByTestId("tool-usage-badge-skill_call")).toBeVisible();
    await activities.nth(1).locator("summary").click();
    const activeBadge = page.getByTestId("tool-usage-badge-skill_active");
    await expect(activeBadge).toContainText("Aktiver Skill");
    await activeBadge.click();
    await expect(page.getByTestId("tool-usage-popup-content")).toContainText(
      "zitieren-nach-apa",
    );
  });

  test("creates a skill with AI and opens it", async ({ page }) => {
    let attempts = 0;
    await page.route("**/v1/responses", async (route) => {
      attempts += 1;
      const item = {
        type: "function_call",
        name: "save_skill",
        arguments: JSON.stringify({
          name: "zitieren-nach-apa",
          description: "Wenn zitiert wird",
          instructions: INSTRUCTIONS,
        }),
      };
      // The first answer contains no skill.
      const events =
        attempts === 1 ? [] : [{ type: "response.output_item.done", item }];
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: [...events, { type: "response.completed", response: {} }]
          .map((event) => `data: ${JSON.stringify(event)}\n\n`)
          .join(""),
      });
    });

    await page.getByTestId("OpenConfigBtn").click();
    await page.getByTestId("settings-nav-gpts").click();
    await page.getByTestId("SkillGenerateBtn").click();
    const input = page.getByTestId("SkillGenerateInput");
    const submit = page.getByTestId("SkillGenerateSubmitBtn");
    await expect(submit).toBeDisabled();
    await input.fill("Soll nach APA zitieren");
    await submit.click();

    // After an error the text is still there for another try.
    await expect(
      page.getByText("Der Skill konnte nicht erstellt werden"),
    ).toBeVisible();
    await expect(input).toHaveValue("Soll nach APA zitieren");
    await submit.click();

    await expect(page.getByTestId("SkillNameInput")).toHaveValue(
      "zitieren-nach-apa",
    );
    await expect(page.getByTestId("SkillInstructionsInput")).toHaveValue(
      INSTRUCTIONS,
    );
    await expect(page.getByTestId("SkillGenerateDialog")).toBeHidden();
    await page.getByRole("button", { name: "Zurück", exact: true }).click();
    await expect(page.getByTestId("SkillRow")).toHaveCount(1);
  });

  test("saves nothing when creating a skill is cancelled", async ({ page }) => {
    // The model never answers.
    await page.route("**/v1/responses", () => undefined);

    await page.getByTestId("OpenConfigBtn").click();
    await page.getByTestId("settings-nav-gpts").click();
    await page.getByTestId("SkillGenerateBtn").click();
    await page.getByTestId("SkillGenerateInput").fill("Soll zitieren");
    await page.getByTestId("SkillGenerateSubmitBtn").click();
    const dialog = page.getByTestId("SkillGenerateDialog");
    await dialog.getByRole("button", { name: "Abbrechen" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByTestId("SkillGenerateBtn")).toBeVisible();
    await expect(page.getByTestId("SkillRow")).toHaveCount(0);
  });
});
