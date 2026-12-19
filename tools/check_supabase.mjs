#!/usr/bin/env node
/**
 * Vellora: check the Supabase set-up for saving enquiries.
 *
 *   npm run check:supabase
 *
 * Reads the URL and publishable key from src/data/site.json → supabase (or the
 * SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY environment variables), then calls the
 * enquiry function with the hidden spam-trap field filled in. The function
 * accepts that call and ignores it, so the check never stores anything.
 */
import { readFileSync } from 'node:fs';

const site = JSON.parse(readFileSync(new URL('../src/data/site.json', import.meta.url), 'utf8'));
const conf = site.supabase || {};
const url = String(process.env.SUPABASE_URL || conf.url || '').trim().replace(/\/+$/, '');
const key = String(process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || conf.publishableKey || '').trim();

function fail(message) {
  console.log(`✗ ${message}`);
  process.exitCode = 1; // let Node finish on its own: process.exit() right after fetch can crash on Windows
}

async function main() {
  if (!url || !key) return fail('Supabase is not set up. Add "url" and "publishableKey" to src/data/site.json → supabase.');
  if (/^sb_secret_/i.test(key)) return fail('That is a SECRET key. Use the publishable key: it is published in the website code.');

  const headers = { 'Content-Type': 'application/json', apikey: key };
  if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`; // legacy anon key

  let res;
  try {
    res = await fetch(`${url}/rest/v1/rpc/vellora_submit_enquiry`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        p_name: 'Set-up check',
        p_phone: '0000000000',
        p_message: 'Connection check (not stored)',
        p_website: 'setup-check', // the spam trap: makes the function skip storing
      }),
    });
  } catch (e) {
    return fail(`Could not reach ${url} (${e.cause?.code || e.message}). Check the URL and your internet connection.`);
  }

  const text = await res.text();
  let info = {};
  try {
    info = JSON.parse(text) || {};
  } catch {
    /* not JSON */
  }

  if (res.ok) {
    console.log(`✓ Connected to ${new URL(url).host}. Enquiries from the website will be saved in vellora.enquiries.`);
    return;
  }
  if (info.code === 'PGRST202' || res.status === 404) {
    return fail('The project is reachable, but the enquiry function is missing. Run supabase/vellora-enquiries.sql in the Supabase SQL Editor, then check again.');
  }
  if (info.code === '42501') {
    return fail('The function exists, but the website key may not call it. Run supabase/vellora-enquiries.sql again: it grants that permission.');
  }
  if (res.status === 401 || res.status === 403) {
    return fail(`The key was refused (${res.status}). Copy the publishable key from Project Settings → API Keys.${info.message ? `\n  ${info.message}` : ''}`);
  }
  return fail(`Unexpected response ${res.status}: ${info.message || text.slice(0, 300)}`);
}

await main();
