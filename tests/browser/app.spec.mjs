import { test, expect } from '@playwright/test';
import { boot } from './fixture.mjs';
const openVerdict=async page=>{
  await page.locator('#discoverTable [data-open]:visible').first().click();
  await page.locator('[data-detail="verdict"]').click();
};
test('catalog, metadata, reception, mobile layout and sign-out',async({page})=>{
 const errors=await boot(page);
 await expect(page.locator('#discoverTable')).toContainText('Fixture Film');
 await expect(page.locator('#discoverTable')).toContainText('4.0/5');
 await expect(page.locator('#discoverTable .desktopTable .pill').first()).toHaveText('New');
 await page.locator('#discoverTable [data-open]:visible').first().click();
 await expect(page.locator('#detailContent')).toContainText('Fixture synopsis');
 await expect(page.locator('#detailContent')).toContainText('Fixture director');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBe(true);
 await page.locator('[data-detail="reviews"]').click();
 await expect(page.locator('#detailContent')).toContainText('120 ratings · Historical snapshot');
 await page.locator('#closeModal').click();
 await page.locator('#cloudLogout').click();
 await expect(page.locator('#loginGate')).toBeVisible();
 expect(errors).toEqual([]);
});
test('poll defers while verdict is open, then merges research without losing feedback',async({page})=>{
 await page.clock.install();const errors=await boot(page);
 await openVerdict(page);
 await page.locator('#detailWatched').check();await page.locator('#feedbackRating').fill('9');
 await page.locator('#feedbackThoughts').fill('Loved the twists');
 await page.evaluate(()=>{fixture.db.fp_titles[0].title='Updated Film';fixture.db.fp_review_scores[0].display_value='4.2/5';});
 await page.clock.runFor(61000);
 await expect(page.locator('#feedbackThoughts')).toHaveValue('Loved the twists');
 expect(await page.evaluate(()=>FPApp.getState().data[0].title)).toBe('Fixture Film');
 await page.locator('#saveFeedback').click();await page.clock.runFor(1000);
 await expect(page.locator('#syncStatus')).toContainText('Synced to Supabase');
 await page.locator('#closeModal').click();await page.clock.runFor(61000);
 await expect(page.locator('#discoverTable')).toContainText('Updated Film');
 expect(await page.evaluate(()=>FPApp.getState().data[0].thoughts)).toBe('Loved the twists');
 expect(await page.evaluate(()=>FPApp.getState().evolutionLog.length)).toBe(1);
 expect(await page.evaluate(()=>fixture.db.fp_user_entries[0].personal_rating)).toBe(9);
 expect(errors).toEqual([]);
});
test('failed save keeps pending feedback and Retry saves it',async({page})=>{
 await boot(page);await openVerdict(page);await page.evaluate(()=>fixture.failWrites=true);
 await page.locator('#feedbackThoughts').fill('Keep this note');await page.locator('#saveFeedback').click();
 await expect(page.locator('#syncStatus')).toContainText('Cloud save failed');
 await page.locator('#closeModal').click();await page.locator('#cloudRefresh').click();
 await expect(page.locator('#syncStatus')).toContainText('Resolve pending');
 await page.evaluate(()=>fixture.failWrites=false);await page.locator('#cloudRetry').click();
 await expect(page.locator('#syncStatus')).toContainText('Synced to Supabase');
 expect(await page.evaluate(()=>fixture.db.fp_user_entries[0].thoughts)).toBe('Keep this note');
});
test('JSON export round-trip preserves Cortex history and rejects malformed imports',async({page})=>{
 await boot(page);await openVerdict(page);await page.locator('#detailWatched').check();
 await page.locator('#feedbackRating').fill('8');await page.locator('#saveFeedback').click();
 await expect(page.locator('#syncStatus')).toContainText('Synced to Supabase');
 await page.locator('#closeModal').click();await page.locator('[data-main="method"]').click();
 const download=page.waitForEvent('download');await page.locator('#exportJson').click();
 const stream=await (await download).createReadStream();const chunks=[];for await(const c of stream)chunks.push(c);
 const exported=JSON.parse(Buffer.concat(chunks).toString());expect(exported.data[0].userRating).toBe(8);
 const messages=[];page.on('dialog',async dialog=>{messages.push(dialog.message());await dialog.accept()});
 const upload=async obj=>page.locator('#importFile').setInputFiles({name:'feedback.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))});
 const invalid=structuredClone(exported);invalid.data[0].userRating='bad';await upload(invalid);
 await expect.poll(()=>messages.join(' ')).toContain('Import unsuccessful');
 expect(await page.evaluate(()=>FPApp.getState().data[0].userRating)).toBe(8);
 exported.data[0].userRating=9;exported.data[0].title='Untrusted research';exported.evolutionLog=[];await upload(exported);
 await expect.poll(()=>messages.join(' ')).toContain('Matching personal feedback imported');
 expect(await page.evaluate(()=>FPApp.getState().evolutionLog.length)).toBe(2);
 expect(await page.evaluate(()=>FPApp.getState().evolutionLog.at(-1).action)).toBe('Feedback imported');
 expect(await page.evaluate(()=>FPApp.getState().data[0].title)).toBe('Fixture Film');
 await expect(page.locator('#syncStatus')).toContainText('Synced to Supabase');
 expect(await page.evaluate(()=>fixture.db.fp_user_entries[0].personal_rating)).toBe(9);
 const csv=page.waitForEvent('download');await page.locator('#exportCsv').click();expect((await csv).suggestedFilename()).toMatch(/\.csv$/);
});
test('title import resolves exact Wikidata identity and requests enrichment',async({page})=>{
 await boot(page);await page.locator('#openTitleImport').click();await page.locator('#titleImportSearch').fill('Q123');
 await page.locator('#titleImportSearchBtn').click();await page.locator('.titleImportResult').click();
 await expect(page.locator('#titleImportTitle')).toHaveValue('Fixture Film');
 // Hold reload so the test can inspect the confirmed import and enrichment request.
 await page.evaluate(()=>FPCloud.reload=async()=>true);
 await page.locator('#titleImportForm button[type="submit"]').click();
 await expect(page.locator('#titleImportDialog')).not.toBeVisible();
 expect(await page.evaluate(()=>fixture.rpcCalls[0].payload.p_entity_id)).toBe('Q123');
 expect(await page.evaluate(()=>fixture.metadataCalls)).toBe(1);
});
test('sign-in errors stay visible and re-enable the controls',async({page})=>{
 await boot(page,{signedIn:false});await page.locator('#googleLogin').click();
 await expect(page.locator('#gateMessage')).toContainText('Google sign-in could not start');
 await expect(page.locator('#googleLogin')).toBeEnabled();
 await page.locator('#emailInput').fill('fixture@example.org');await page.locator('#loginSubmit').click();
 await expect(page.locator('#gateMessage')).toContainText('Fixture email failure');
 await expect(page.locator('#loginSubmit')).toBeEnabled();
});

test('nightly ledger event refreshes discoveries before the polling interval',async({page})=>{
 await page.clock.install();
 await boot(page);
 await expect(page.locator('#catalogLastChecked')).toContainText('Catalog checked');
 await page.evaluate(()=>{
   fixture.db.fp_titles[0].title='Verified nightly discovery';
   fixture.notifyNightly();
 });
 await expect(page.locator('#discoverTable')).toContainText('Verified nightly discovery');
});
