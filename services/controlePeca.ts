import { ControlePeca, DocumentType } from '../types';

// Aplica o número de controle (registro no catálogo) aos dados de uma peça. No DFD e no ETP, que já têm
// o campo de número, ele também é preenchido ali. Função pura: usada ao registrar e ao reabrir do catálogo.
export const aplicarControleAosDados = <T extends object>(tipo: string, dados: T, c: ControlePeca): T => {
    const numeroTexto = String(c.numero).padStart(4, '0');
    const base = { ...dados, controle: c } as any;
    if (tipo === DocumentType.DFD) return { ...base, numeroMemo: numeroTexto, ano: String(c.ano) };
    if (tipo === DocumentType.ETP) return { ...base, numero: numeroTexto, ano: String(c.ano) };
    return base;
};

// Pacote no mesmo formato do arquivo gerado pelo botão "Exportar".
export const montarPacote = (tipo: string, dados: unknown) => ({
    type: tipo,
    version: '1.0',
    createdAt: new Date().toISOString(),
    data: dados
});
