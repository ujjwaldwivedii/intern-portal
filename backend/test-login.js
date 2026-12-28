const URL = "http://localhost:4000/api";

async function login(password) {
  const res = await fetch(`${URL}/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "asha.rao@interns.test", password }),
  });
  return { status: res.status, data: await res.json() };
}

async function run() {
  const wrong = await login("wrong-password");
  console.log("Wrong password:", wrong.status, wrong.data.error);

  const right = await login("Intern@123");
  console.log("Right password:", right.status, right.data.role);

  const me = await fetch(`${URL}/me`, { headers: { Authorization: `Bearer ${right.data.token}` } });
  console.log("With token:", me.status, (await me.json()).email);

  const noToken = await fetch(`${URL}/me`);
  console.log("Without token:", noToken.status);
}

run();