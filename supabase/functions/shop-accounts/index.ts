// Creates and maintains shop sign-in accounts that use a shop ID + password.
// The ID is mapped to an internal address that never receives mail, so
// passwords are reset by the owner (helpers) or a system administrator (owner).
import { createClient } from 'npm:@supabase/supabase-js@2.89.0';

const DOMAIN = 'id.mmcute-studio.invalid';
const ID_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/;
const HELPER_ROLES = ['catalog', 'sales', 'viewer'];
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

class Fail extends Error {
  constructor(message: string, public status = 400) { super(message); }
}
const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

function cleanId(value: unknown) {
  const id = String(value ?? '').trim().toLowerCase();
  if (!ID_PATTERN.test(id)) throw new Fail('ID ต้องยาว 3–30 ตัว ใช้ a–z, 0–9, จุด, ขีด หรือขีดล่าง และขึ้นต้นด้วยตัวอักษรหรือตัวเลข');
  return id;
}
function cleanPassword(value: unknown) {
  const password = String(value ?? '');
  if (password.length < 8 || password.length > 72) throw new Fail('รหัสผ่านต้องยาว 8–72 ตัวอักษร');
  return password;
}
function sameSecret(a: string, b: string) {
  const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

async function createAccount(loginId: string, password: string, role: string) {
  const email = `${loginId}@${DOMAIN}`;
  const { data: taken } = await admin.from('shop_members').select('login_id').eq('login_id', loginId).maybeSingle();
  if (taken) throw new Fail('ID นี้ถูกใช้แล้ว', 409);
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true, app_metadata: { login_id: loginId } });
  if (error || !data.user) throw new Fail(error?.message?.includes('already') ? 'ID นี้ถูกใช้แล้ว' : 'สร้างบัญชีไม่สำเร็จ', 409);
  const { error: e } = await admin.from('shop_members').insert({ email, login_id: loginId, user_id: data.user.id, role, active: true });
  if (e) {
    await admin.auth.admin.deleteUser(data.user.id);
    throw new Fail('บันทึกสิทธิ์ไม่สำเร็จ', 500);
  }
  return { login_id: loginId, role };
}

async function callerRole(req: Request) {
  const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!token) throw new Fail('กรุณาเข้าสู่ระบบ', 401);
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) throw new Fail('กรุณาเข้าสู่ระบบใหม่', 401);
  const { data: me } = await admin.from('shop_members').select('role,active').eq('user_id', data.user.id).maybeSingle();
  return me?.active ? me.role : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === 'setup') {
      const code = Deno.env.get('SHOP_SETUP_CODE') ?? '';
      if (!code || !sameSecret(String(body.setup_code ?? '').trim(), code)) throw new Fail('รหัสตั้งค่าครั้งแรกไม่ถูกต้อง', 403);
      const { count } = await admin.from('shop_members').select('*', { count: 'exact', head: true }).eq('role', 'owner');
      if ((count ?? 0) > 0) throw new Fail('ตั้งค่าเจ้าของร้านไปแล้ว', 409);
      return reply(await createAccount(cleanId(body.login_id), cleanPassword(body.password), 'owner'));
    }
    if (await callerRole(req) !== 'owner') throw new Fail('เฉพาะเจ้าของร้านเท่านั้น', 403);
    if (body.action === 'create') {
      const role = String(body.role ?? '');
      if (!HELPER_ROLES.includes(role)) throw new Fail('สิทธิ์ไม่ถูกต้อง');
      return reply(await createAccount(cleanId(body.login_id), cleanPassword(body.password), role));
    }
    if (body.action === 'reset') {
      const loginId = cleanId(body.login_id);
      const { data: m } = await admin.from('shop_members').select('user_id,role').eq('login_id', loginId).maybeSingle();
      if (!m?.user_id || m.role === 'owner') throw new Fail('ไม่พบผู้ช่วยร้านนี้', 404);
      const { error } = await admin.auth.admin.updateUserById(m.user_id, { password: cleanPassword(body.password) });
      if (error) throw new Fail('ตั้งรหัสผ่านใหม่ไม่สำเร็จ', 500);
      return reply({ login_id: loginId });
    }
    throw new Fail('ไม่รู้จักคำสั่งนี้');
  } catch (e) {
    const status = e instanceof Fail ? e.status : 500;
    if (status === 500) console.error(e);
    return reply({ error: e instanceof Fail ? e.message : 'เกิดข้อผิดพลาด' }, status);
  }
});
