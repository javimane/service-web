import {afterEach,beforeEach,describe,it,expect,vi} from "vitest";
import {render,screen,cleanup,act,fireEvent,waitFor} from "@testing-library/react";
import Guest from "../src/app/envios-particulares/acceso/[token]/page";

vi.mock("next/navigation",()=>({useParams:()=>({token:"x".repeat(43)})}));
vi.mock("qrcode",()=>({default:{toDataURL:async()=>"data:image/png;base64,AA=="}}));
const response=(data:unknown)=>({ok:true,status:200,json:async()=>data});
const preview={valid:true,stage:'delivery',opened:false};
const delivery={...preview,opened:true,shipment_status:'destination',expires_at:new Date(Date.now()+3600000).toISOString(),code:'648220',qr_payload:'private-confirmation',address:'Calle de prueba',total_packages:1};
const request=vi.fn();
beforeEach(()=>{request.mockReset();vi.stubGlobal('fetch',request);});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
async function enter(){
 request.mockResolvedValueOnce(response(preview)).mockResolvedValueOnce(response({...delivery,session_token:"a".repeat(43)})).mockResolvedValue(response(delivery));
 render(<Guest/>);
 const button=await screen.findByRole("button",{name:/Ver datos/});
 expect(request).toHaveBeenCalledTimes(1);
 expect(request.mock.calls[0][1].method).toBe("GET");
 expect(screen.queryByText(delivery.code)).toBeNull();
 fireEvent.click(button);
 await screen.findByText(delivery.code);
 await screen.findByAltText(/QR del/);
 expect(request.mock.calls.filter(([path])=>path.endsWith('/open'))).toHaveLength(1);
}
describe('Invitados sin cuenta',()=>{
 it('oculta el código y el QR al perder conexión y comprueba la revocación al volver',async()=>{
   await enter();
   act(()=>{window.dispatchEvent(new Event('offline'))});
   expect(screen.queryByText(delivery.code)).toBeNull();
   expect(screen.queryByAltText(/QR del/)).toBeNull();
   request.mockResolvedValue(response({valid:false,reason:'revoked',message:'Acceso revocado'}));
   act(()=>{window.dispatchEvent(new Event('online'))});
   await screen.findByText('Acceso revocado');
   expect(screen.queryByText(delivery.code)).toBeNull();
 });
 it('descarta lecturas fuera de orden y vuelve a bloquear si falla la consulta',async()=>{
   await enter();
   let release!:(v:unknown)=>void;
   request.mockImplementationOnce(()=>new Promise(r=>{release=r}));
   act(()=>window.dispatchEvent(new Event('pageshow')));
   expect(screen.queryByText(delivery.code)).toBeNull();
   request.mockRejectedValueOnce(new Error('Sin red'));
   act(()=>window.dispatchEvent(new Event('online')));
   await waitFor(()=>expect(screen.queryByText(/Verificando enlace/)).toBeNull());
   await act(async()=>release(response(delivery)));
   expect(screen.queryByText(delivery.code)).toBeNull();
 });
});
