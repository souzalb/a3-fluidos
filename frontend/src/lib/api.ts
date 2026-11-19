import { useEffect, useState } from 'react';

export type Pipe = { diameter:number; length:number; roughness:number; k:number };
export type PipeResult = { q:number; area:number; velocity:number; reynolds:number; regime:string; friction:number; distributed:number; local:number; total:number; pressure:number; shear:number; warning:string; lossCurve:{x:number;h:number}[]; profile:{r:number;u:number}[] };
export type PumpResult = { q:number; h:number; hydraulic:number; shaft:number; residual:number; warning:string; curve:{a:number;b:number}; maxQ:number; points:{q:number;bomba:number;sistema:number}[] };
export type NetworkResult = { branches:PipeResult[]; residual:number } & ({kind:'parallel';head:number;flows:number[]}|{kind:'series';total:number});
export const water = {rho:998.2,mu:.001002};
type Result<T> = { result?:T; error?:string; loading:boolean; retry:()=>void };

/** Request identity hides stale results immediately, before effects run.
 * Aborting the previous request prevents out-of-order responses and unmount writes. */
export function useCalculation<T>(endpoint:string, payload:unknown, enabled=true):Result<T> {
  const [attempt,setAttempt]=useState(0);
  const body=JSON.stringify(payload);
  const key=endpoint+body+attempt;
  const [state,setState]=useState<{key:string;result?:T;error?:string;loading:boolean}>({key:'',loading:true});
  useEffect(()=>{
    if(!enabled)return;
    const controller=new AbortController();
    let timedOut=false;
    const timer=setTimeout(async()=>{
      setState({key,loading:true});
      const timeout=setTimeout(()=>{timedOut=true;controller.abort();},15000);
      try {
        const response=await fetch(`/api/${endpoint}`,{method:'POST',headers:{'Content-Type':'application/json'},body,signal:controller.signal});
        const contentType=response.headers.get('content-type')||'';
        if(!contentType.includes('application/json'))throw new Error('API Python indisponível. Verifique se o servidor foi iniciado.');
        const data=await response.json();
        if(!response.ok)throw new Error(typeof data.detail==='string'?data.detail:'Confira os parâmetros informados.');
        if(!controller.signal.aborted)setState({key,result:data as T,loading:false});
      } catch(error) {
        if(controller.signal.aborted&&!timedOut)return;
        const message=timedOut?'O cálculo demorou além do esperado. Tente novamente.':error instanceof TypeError?'Não foi possível conectar à API Python. Verifique a conexão e tente novamente.':error instanceof Error?error.message:'Falha no cálculo.';
        setState({key,error:message,loading:false});
      } finally {clearTimeout(timeout);}
    },200);
    return ()=>{clearTimeout(timer);controller.abort();};
  },[endpoint,body,key,enabled]);
  const retry=()=>setAttempt(a=>a+1);
  return enabled&&state.key===key?{...state,retry}:{loading:enabled,retry};
}
