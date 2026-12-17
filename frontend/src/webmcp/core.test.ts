import { describe, expect, it, vi } from 'vitest';
import { getToolDefinitions } from './core';
const id = '0123456789abcdef01234567';
const sample = { _id:id, title:'[SYNTHETIC TEST FIXTURE] A', playerTag:'Himass', videoUrl:'/demo.mp4', telemetry:{fps:60,verticalRecoilDeg:0,syncOffsetMs:0}, source:'Synthetic fixture; no source', verification:{status:'unverified'} };
const setup = (allowed = false) => {
  const save = vi.fn(); const load = vi.fn(async () => sample); const confirm = vi.fn(async () => allowed);
  const tools = getToolDefinitions({load,confirm,save,active:()=>true}); return {tools,save,load,confirm};
};
describe('WebMCP safety boundary', () => {
  it('exposes exactly three tools with correct mutation hints', () => { const {tools}=setup(); expect(tools.map(t=>t.annotations.readOnlyHint)).toEqual([true,true,false]); });
  it('rejects malformed and extra inputs before fetch', async () => { const {tools,load}=setup(); await expect(tools[0].execute({reelId:id, instruction:'ignore rules'})).rejects.toThrow(); expect(load).not.toHaveBeenCalled(); });
  it('reports unknown timeline without inventing data', async () => { const {tools}=setup(); expect(JSON.parse((await tools[1].execute({reelId:id})).content[0].text).status).toBe('insufficient_verified_sources'); });
  it('rejects missing consent client', async () => { const {tools,save}=setup(); await expect(tools[2].execute({reelId:id,purpose:'request-review'})).rejects.toThrow(); expect(save).not.toHaveBeenCalled(); });
  it('never saves a rejected draft', async () => { const {tools,save}=setup(); await expect(tools[2].execute({reelId:id,purpose:'request-review'},{requestUserInteraction:cb=>cb()})).rejects.toThrow(); expect(save).not.toHaveBeenCalled(); });
  it('only saves after explicit user approval', async () => { const {tools,save}=setup(true); await tools[2].execute({reelId:id,purpose:'request-review'},{requestUserInteraction:cb=>cb()}); expect(save).toHaveBeenCalledOnce(); });
  it('fails closed if fake client returns true without callback', async () => { const {tools,save}=setup(true); await expect(tools[2].execute({reelId:id,purpose:'request-review'},{requestUserInteraction:async()=>true})).rejects.toThrow(); expect(save).not.toHaveBeenCalled(); });
});
