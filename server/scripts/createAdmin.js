import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import bcrypt from "bcryptjs";
import pool from "../src/config/db.js";

class ProvisioningError extends Error {}

const isValidEmail = (email) =>
  email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

const askLine = async (prompt) => {
  const interface_ = createInterface({ input: stdin, output: stdout });
  try {
    return await interface_.question(prompt);
  } finally {
    interface_.close();
  }
};

const askHidden = (prompt) => {
  if (!stdin.isTTY || typeof stdin.setRawMode !== "function") {
    throw new ProvisioningError(
      "A terminal is required to enter the password securely.",
    );
  }

  stdout.write(prompt);
  stdin.setEncoding("utf8");
  stdin.setRawMode(true);
  stdin.resume();

  return new Promise((resolve, reject) => {
    let password = "";

    const finish = (error) => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(false);
      stdin.pause();
      stdout.write("\n");
      if (error) {
        reject(error);
      } else {
        resolve(password);
      }
    };

    const onData = (input) => {
      for (const character of input) {
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u0003" || character === "\u0004") {
          finish(new ProvisioningError("Password entry cancelled."));
          return;
        }
        if (character === "\u007f" || character === "\b") {
          password = [...password].slice(0, -1).join("");
        } else if (character >= " ") {
          password += character;
        }
      }
    };

    stdin.on("data", onData);
  });
};

const validatePassword = (password) => {
  if ([...password].length < 12) {
    throw new ProvisioningError(
      "Password must be at least 12 characters long.",
    );
  }
  if (
    !/[a-z]/.test(password) ||
    !/[A-Z]/.test(password) ||
    !/[0-9]/.test(password) ||
    !/[^A-Za-z0-9]/.test(password)
  ) {
    throw new ProvisioningError(
      "Password must include lowercase, uppercase, a number, and a symbol.",
    );
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new ProvisioningError(
      "Password must be no more than 72 UTF-8 bytes for bcrypt.",
    );
  }
};

const main = async () => {
  if (!stdin.isTTY) {
    throw new ProvisioningError(
      "Run this command from an interactive terminal.",
    );
  }

  const emailInput = await askLine("Administrator email: ");
  const email = emailInput.trim().toLowerCase();
  if (!isValidEmail(email)) {
    throw new ProvisioningError("Enter a valid email address.");
  }

  const fullName = (await askLine("Administrator full name: ")).trim();
  if (!fullName) {
    throw new ProvisioningError("Full name cannot be empty.");
  }

  const password = await askHidden("Password: ");
  validatePassword(password);
  const confirmation = await askHidden("Confirm password: ");
  if (password !== confirmation) {
    throw new ProvisioningError("Passwords do not match.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  try {
    await pool.query(
      `INSERT INTO public.admins (email, password_hash, full_name, is_active)
       VALUES ($1, $2, $3, true)`,
      [email, passwordHash, fullName],
    );
  } catch (error) {
    if (error.code === "23505") {
      throw new ProvisioningError(
        "An administrator with that email already exists.",
      );
    }
    throw new ProvisioningError(
      "Could not create the administrator. Check database connectivity and try again.",
    );
  }
};

try {
  await main();
  console.log("Administrator created successfully.");
} catch (error) {
  console.error(
    error instanceof ProvisioningError
      ? error.message
      : "Administrator provisioning failed.",
  );
  process.exitCode = 1;
} finally {
  await pool.end();
}
