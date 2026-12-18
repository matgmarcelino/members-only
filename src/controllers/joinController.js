import { makeMember } from "../db/join.js";

export async function joinGet(req, res) {
  res.render("join", { PageTitle: "Join the club" });
}

export async function joinPost(req, res) {
  const { passcode } = req.body;
  const errors = [];

  if (!passcode) errors.push({ msg: "Passcode is required!" });
  if (errors.length) {
    return res.status(400).render("join", {
      PageTitle: "Join the club",
      errors,
    });
  }

  if (!isCorrectPasscode(passcode)) {
    return res.status(400).render("join", {
      PageTitle: "Join the club",
      errors: [{ msg: "Incorrect passcode." }],
    });
  }

  // Make the user a member
  await makeMember(req.user.id);

  res.redirect("/");
}

function isCorrectPasscode(passcode = "") {
  const expected = process.env.MEMBER_PASSCODE ?? "";
  return (
    expected.length > 0 &&
    passcode.length === expected.length &&
    passcode === expected
  );
}
