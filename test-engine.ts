import { balanceEquation, verifySolution } from './src/engine/balancer';

const cases = [
  'C3H8 + O2 -> CO2 + H2O',
  'H2 + O2 -> H2O',
  'Fe + O2 -> Fe2O3',
  'Ca(OH)2 + HCl -> CaCl2 + H2O',
  'Al2(SO4)3 + NaOH -> Al(OH)3 + Na2SO4',
  'K4[Fe(CN)6] + H2O + H2SO4 -> K2SO4 + FeSO4 + (NH4)2SO4 + CO',
];

for (const eq of cases) {
  const r = balanceEquation(eq);
  if (!r.balanced) {
    console.log('FAIL', eq, r.error);
    continue;
  }
  const ok = r.solutions.every((s) => verifySolution(r.compounds, r.elements, s.coefficients));
  console.log(
    `${ok ? 'OK ' : 'BAD'} nullity=${r.nullity} rank=${r.rank} :: ${r.solutions[0].balancedEquation}  (${r.solutions.length} sol)`
  );
}
