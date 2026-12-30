// @vitest-environment node
import {it, expect, vi, afterEach} from 'vitest';
import {NextRequest} from 'next/server';
import {GET,POST} from '../src/app/api/private-shipments/guest/[...path]/route';

afterEach(()=>vi.unstubAllGlobals());
it('el proxy de invitado excluye la sesión del comprador, el referer y la caché', async()=>{
 const upstream=vi.fn().mockResolvedValue(new Response('{}'));
 vi.stubGlobal('fetch',upstream);
 const res=await GET(new NextRequest('https://example.org/api/private-shipments/guest/access',{headers:{
   cookie:'owner=example',authorization:'example',referer:'https://example.org/test','x-guest-token':'a'.repeat(43),'x-guest-session':'b'.repeat(43)
 }}),{params:Promise.resolve({path:['access']})});
 expect(res.status).toBe(200);
 const [url,options]=upstream.mock.calls[0];
 expect(url).not.toContain('a'.repeat(43));
 expect(options.headers['x-guest-token']).toBe('a'.repeat(43));
 expect(options.headers['x-guest-session']).toBe('b'.repeat(43));
 expect(new Headers(options.headers).has('cookie')).toBe(false);
 expect(new Headers(options.headers).has('authorization')).toBe(false);
 expect(new Headers(options.headers).has('referer')).toBe(false);
 expect(res.headers.get('cache-control')).toContain('no-store');
 expect(options.cache).toBe('no-store');
});
it('descarta rutas ajenas al flujo sin reenviarlas',async()=>{
 const upstream=vi.fn();
 vi.stubGlobal('fetch',upstream);
 const res=await POST(new NextRequest('https://example.org/api/private-shipments/guest/test',{method:'POST'}),{params:Promise.resolve({path:['test']})});
 expect(res.status).toBe(404);
 expect(upstream).not.toHaveBeenCalled();
});
