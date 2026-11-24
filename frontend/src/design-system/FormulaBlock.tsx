import katex from 'katex';
import 'katex/dist/katex.min.css';
export const equations = [
 String.raw`A=\frac{\pi D^2}{4},\quad V=\frac Q A,\quad Re=\frac{\rho VD}{\mu}`,
 String.raw`Q=\frac{\pi D^4\Delta p}{128\mu L},\quad u(r)=2V\left[1-\left(\frac r R\right)^2\right]`,
 String.raw`Q=\frac{bh^3\Delta p}{12\mu L}`,
 String.raw`f=\frac{64}{Re}\;\text{(laminar)},\quad \tau_w=\frac{f\rho V^2}{8}`,
 String.raw`H_B=\frac{\Delta p}{\rho g}+\frac{\alpha_2V_2^2-\alpha_1V_1^2}{2g}+\Delta z+h_L`,
 String.raw`Q=C_d A_2\sqrt{\frac{2\Delta p}{\rho(1-\beta^4)}}`,
 String.raw`P_h=\rho gQH,\quad P_e=\frac{P_h}{\eta},\quad \eta=\frac{P_h}{P_e}`,
 String.raw`\frac{Q_2}{Q_1}=\frac{N_2}{N_1},\quad \frac{H_2}{H_1}=\left(\frac{N_2}{N_1}\right)^2,\quad \frac{P_2}{P_1}=\left(\frac{N_2}{N_1}\right)^3`,
 String.raw`H_E=\frac{U_2V_{\theta2}-U_1V_{\theta1}}{g}`,
];
export function FormulaBlock({tex}:{tex:string}) {
 return <div className="formula-strip" dangerouslySetInnerHTML={{__html:katex.renderToString(tex,{throwOnError:false,trust:false,displayMode:true,output:'htmlAndMathml'})}}/>;
}
