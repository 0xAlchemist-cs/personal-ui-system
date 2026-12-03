import { AvatarCircles } from '../../vendor/magicui/avatar-circles';
import avatarA from './assets/avatar-a.svg';
import avatarB from './assets/avatar-b.svg';
import avatarC from './assets/avatar-c.svg';
const avatars = [avatarA, avatarB, avatarC].map(imageUrl => ({ imageUrl, profileUrl: '#people' }));
export default function AvatarCirclesDemo() {
  return <div className="s03-demo" data-s03="avatar-circles"><div className="s03-button-demo" id="people"><AvatarCircles avatarUrls={avatars} numPeople={0} /><h2 className="text-3xl">一起，把想法做出来。</h2><p>三张本地原创头像，链接只指向本页。</p></div></div>;
}
