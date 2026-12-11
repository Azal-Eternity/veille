import type { JSX } from 'preact';

export function Squelette(): JSX.Element {
  return (
    <div class="squelette" role="status">
      <span class="invisible">Chargement de la veille…</span>
      <div class="sq sq--date" />
      <div class="sq sq--date sq--date2" />
      <div class="sq sq--ligne" style={{ width: '46%' }} />
      <div class="sq sq--retenir" />
      {[0, 1].map((i) => (
        <div class="carte" key={i}>
          <div class="sq sq--titre" />
          <div class="sq sq--titre" style={{ width: '62%' }} />
          <div class="sq sq--ligne" />
          <div class="sq sq--ligne" style={{ width: '78%' }} />
        </div>
      ))}
    </div>
  );
}
