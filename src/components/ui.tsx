import { award, DRAWN, icons, livePip, portrait, type IconName } from '@/lib/art';

// All markup passed below is static artwork from lib/art.ts.
const html = (s: string) => ({ dangerouslySetInnerHTML: { __html: s } });
export const Icon = ({ name }: { name: IconName }) => <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" {...html(icons[name])} />;
export const Award = ({ n }: { n: number }) => <svg className="prize" viewBox="0 0 64 64" aria-hidden="true" {...html(award(n))} />;
export const Portrait = ({ n }: { n: number }) => n >= DRAWN ? <svg viewBox="0 0 100 100" aria-hidden="true"><image href={`/studio/faces/${n}.webp`} width="100" height="100" /></svg> : <svg viewBox="0 0 100 100" aria-hidden="true" {...html(portrait(n))} />;
export const LivePip = ({ mode = 'wave' }: { mode?: string }) => <svg className={`livePip ${mode}`} viewBox="0 0 120 100" aria-hidden="true" {...html(livePip)} />;
export const Bird = ({ n }: { n: number }) => <span aria-hidden="true" className={`pip p${n}`} />;
export const NavArt = ({ icon, paint }: { icon: IconName; paint: string }) => <span className="navArt" style={{ '--paint': paint } as React.CSSProperties}><Icon name={icon} /></span>;
/** A cut-out picture from public/studio, for example pip/plan or team/fox-think. */
// eslint-disable-next-line @next/next/no-img-element
export const Pic = ({ name }: { name: string }) => <img className="pic" src={`/studio/${name}.webp`} alt="" loading="lazy" />;
export const Says = ({ pic, title, children }: { pic: string; title: string; children: React.ReactNode }) => <div className="says"><Pic name={pic} /><div><b>{title}</b><p>{children}</p></div></div>;
/** The official SmartLabs logo. */
// eslint-disable-next-line @next/next/no-img-element
export const Logo = () => <img className="logo" src="/studio/logo.webp" width={720} height={125} alt="SmartLabs" />;

export const Heading = ({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) => (
  <div className="page-heading"><div><h1>{title}</h1><p>{text}</p></div>{children}</div>
);
export const Loading = ({ text = 'Opening your studio…' }) => <div className="loading" role="status"><LivePip />{text}</div>;
