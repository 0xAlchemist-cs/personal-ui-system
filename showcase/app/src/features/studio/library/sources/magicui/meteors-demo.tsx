import { Meteors } from "../../vendor/magicui/meteors";

export default function MeteorsDemo() {

  return <div className="s03-demo" data-s03="meteors"><div className="s03-pattern"><Meteors number={18} minDelay={0} maxDelay={0.4} minDuration={1} maxDuration={3} angle={215} /><h2>让灵感划过夜空。</h2></div></div>;
}
