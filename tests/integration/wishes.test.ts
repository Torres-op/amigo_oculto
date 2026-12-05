import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { sendEmail } from "@/lib/email";
import { createGroupWithDraw } from "@/lib/groups";
import { completeClaim } from "@/lib/participants";
import { createGroupSchema, wishInputSchema } from "@/lib/validation";
import {
  addWish,
  getReceiverView,
  notifyFirstWish,
  removeWish,
  updateWish,
  type ParticipantRef,
} from "@/lib/wishes";
import { Group } from "@/models/Group";
import { MAX_WISHES, Participant } from "@/models/Participant";
import {
  HOOK_TIMEOUT_MS,
  connectTestDatabase,
  disconnectTestDatabase,
  testUri,
} from "./database";

vi.mock("@/lib/email", () => ({
  sendEmail: vi.fn(),
}));

const sendEmailMock = vi.mocked(sendEmail);

const textWish = (title: string) =>
  wishInputSchema.parse({ type: "text", title, note: "" });

interface TestGroup {
  groupId: string;
  byName: Map<string, { id: string; receiverId: string }>;
}

async function createTestGroup(): Promise<TestGroup> {
  const created = await createGroupWithDraw(
    createGroupSchema.parse({
      name: "Natal",
      eventDate: "",
      budget: "",
      participants: ["Ana", "Bruno", "Carla"],
      exclusions: [],
    }),
  );
  const group = await Group.findOne({ slug: created.slug }).lean();
  const participants = await Participant.find({ groupId: group?._id }).lean();

  return {
    groupId: String(group?._id),
    byName: new Map(
      participants.map((participant) => [
        participant.name,
        {
          id: participant._id.toString(),
          receiverId: String(participant.receiverId),
        },
      ]),
    ),
  };
}

function nameOf(group: TestGroup, id: string): string {
  return [...group.byName].find(([, value]) => value.id === id)?.[0] ?? "";
}

describe.skipIf(!testUri)("wishes with MongoDB", () => {
  let group: TestGroup;
  let ana: ParticipantRef;

  beforeAll(() => connectTestDatabase("wishes"), HOOK_TIMEOUT_MS);

  afterAll(disconnectTestDatabase, HOOK_TIMEOUT_MS);

  beforeEach(async () => {
    sendEmailMock.mockReset();
    group = await createTestGroup();

    for (const [name, { id }] of group.byName) {
      await completeClaim(group.groupId, id, `${name.toLowerCase()}@example.com`);
    }

    ana = { groupId: group.groupId, participantId: group.byName.get("Ana")!.id };
  });

  it("adds link and text wishes", async () => {
    expect(
      await addWish(
        ana,
        wishInputSchema.parse({
          type: "link",
          url: "https://loja.example.com/fone",
          title: "Fone",
          image: "https://loja.example.com/fone.jpg",
          price: "R$ 199,90",
          note: "",
        }),
      ),
    ).toBe("added");
    expect(await addWish(ana, textWish("Meia de lã"))).toBe("added");

    const stored = await Participant.findById(ana.participantId).lean();

    expect(stored?.wishes.map((wish) => wish.title)).toEqual([
      "Fone",
      "Meia de lã",
    ]);
    expect(stored?.wishes[0]).toMatchObject({
      type: "link",
      price: "R$ 199,90",
    });
    expect(stored?.wishes[1].createdAt).toBeInstanceOf(Date);
  });

  it(`limits the list to ${MAX_WISHES} wishes even with parallel requests`, async () => {
    const results = await Promise.all(
      Array.from({ length: MAX_WISHES + 3 }, (_, index) =>
        addWish(ana, textWish(`Item ${index}`)),
      ),
    );
    const stored = await Participant.findById(ana.participantId).lean();

    expect(results.filter((result) => result === "added")).toHaveLength(
      MAX_WISHES,
    );
    expect(stored?.wishes).toHaveLength(MAX_WISHES);
  });

  it("updates and removes only the owner's wishes", async () => {
    await addWish(ana, textWish("Livro"));

    const wishId = (await Participant.findById(ana.participantId).lean())!
      .wishes[0]._id.toString();
    const bruno = {
      groupId: group.groupId,
      participantId: group.byName.get("Bruno")!.id,
    };

    expect(
      await updateWish(bruno, wishId, { title: "Invadido", note: null }),
    ).toBe("not_found");
    expect(await removeWish(bruno, wishId)).toBe("not_found");
    expect(
      await updateWish(ana, wishId, { title: "Livro 1984", note: "Capa dura" }),
    ).toBe("changed");

    let stored = await Participant.findById(ana.participantId).lean();

    expect(stored?.wishes[0]).toMatchObject({
      title: "Livro 1984",
      note: "Capa dura",
    });

    await updateWish(ana, wishId, { title: "Livro 1984", note: null });
    stored = await Participant.findById(ana.participantId).lean();
    expect(stored?.wishes[0].note).toBeUndefined();

    expect(await removeWish(ana, wishId)).toBe("changed");
    stored = await Participant.findById(ana.participantId).lean();
    expect(stored?.wishes).toHaveLength(0);
  });

  it("shows the receiver name and wishes without private data", async () => {
    await addWish(ana, textWish("Chocolate"));

    const view = await getReceiverView(group.groupId, ana.participantId);

    expect(view).toEqual({
      name: "Ana",
      wishes: [
        expect.objectContaining({ title: "Chocolate", type: "text" }),
      ],
    });
    expect(JSON.stringify(view)).not.toContain("@example.com");
    expect(JSON.stringify(view)).not.toContain("receiverId");
  });

  it("notifies the giver only once about the first wish", async () => {
    const giverName = [...group.byName].find(
      ([, value]) => value.receiverId === ana.participantId,
    )?.[0];
    const notification = {
      ...ana,
      groupName: "Natal",
      myAreaUrl: "http://localhost:3000/g/natal/minha-area",
    };

    await addWish(ana, textWish("Primeiro"));
    expect(await notifyFirstWish(notification)).toBe(true);
    await addWish(ana, textWish("Segundo"));
    expect(await notifyFirstWish(notification)).toBe(false);

    expect(sendEmailMock).toHaveBeenCalledTimes(1);
    expect(sendEmailMock.mock.calls[0][0]).toMatchObject({
      to: `${giverName?.toLowerCase()}@example.com`,
      subject: "Seu amigo secreto adicionou um desejo!",
    });
    expect(sendEmailMock.mock.calls[0][0].text).toContain("Ana");
  });

  it("does not notify when the giver has not entered yet", async () => {
    const giverId = [...group.byName].find(
      ([, value]) => value.receiverId === ana.participantId,
    )?.[1].id;

    await Participant.updateOne(
      { _id: giverId },
      { $set: { claimed: false, email: null } },
    );
    await addWish(ana, textWish("Primeiro"));

    expect(
      await notifyFirstWish({
        ...ana,
        groupName: "Natal",
        myAreaUrl: "http://localhost:3000",
      }),
    ).toBe(false);
    expect(sendEmailMock).not.toHaveBeenCalled();
    expect(
      (await Participant.findById(ana.participantId).lean())?.notifiedFirstWish,
    ).toBe(false);
  });

  it("allows a new attempt when sending the notification fails", async () => {
    sendEmailMock.mockRejectedValueOnce(new Error("Resend down"));
    await addWish(ana, textWish("Primeiro"));

    const notification = {
      ...ana,
      groupName: "Natal",
      myAreaUrl: "http://localhost:3000",
    };

    expect(await notifyFirstWish(notification)).toBe(false);
    expect(await notifyFirstWish(notification)).toBe(true);
    expect(nameOf(group, ana.participantId)).toBe("Ana");
  });
});
