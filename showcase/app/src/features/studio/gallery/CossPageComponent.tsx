import { useId, useState } from 'react';
import { Tabs } from '@base-ui/react/tabs';
import type { Json } from '../document/types';
import { Avatar, AvatarFallback } from './coss/avatar';
import { Badge } from './coss/badge';
import { Button } from './coss/button';
import { Checkbox } from './coss/checkbox';
import { InputGroup, InputGroupAddon, InputGroupInput } from './coss/input-group';
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from './coss/progress';
import { SegmentedControl, SegmentedControlItem } from './coss/segmented-control';
import { Separator } from './coss/separator';
import { Sheet, SheetDescription, SheetHeader, SheetPanel, SheetPopup, SheetTitle, SheetTrigger } from './coss/sheet';
import { Slider } from './coss/slider';
import { Switch } from './coss/switch';
import { Textarea } from './coss/textarea';

function PreviewButton({ props }: { props: Record<string, Json> }) {
  const [count, setCount] = useState(0);
  const variant = props.variant === 'outline' || props.variant === 'secondary' ? props.variant : 'default';
  return <div className="sg-coss-preview-button">
    <Button className="sg-coss-page-action" variant={variant} disabled={props.disabled === true} onClick={() => setCount(value => value + 1)}>{String(props.label)}</Button>
    <span role="status">{count > 0 && `${props.feedback} · ${count} 次`}</span>
  </div>;
}

function PreviewSegments({ props }: { props: Record<string, Json> }) {
  const [active, setActive] = useState(props.initialTab);
  return <Tabs.Root className="sg-coss-demo-stack sg-coss-page-field sg-coss-page-segments" value={active} onValueChange={setActive}>
    <SegmentedControl render={<Tabs.List aria-label={String(props.label)} activateOnFocus />}>
      <SegmentedControlItem render={<Tabs.Tab value="first" />} data-pressed={active === 'first' ? '' : undefined}>{String(props.firstLabel)}</SegmentedControlItem>
      <SegmentedControlItem render={<Tabs.Tab value="second" />} data-pressed={active === 'second' ? '' : undefined}>{String(props.secondLabel)}</SegmentedControlItem>
    </SegmentedControl>
    <Tabs.Panel value="first">{String(props.firstContent)}</Tabs.Panel>
    <Tabs.Panel value="second">{String(props.secondContent)}</Tabs.Panel>
  </Tabs.Root>;
}

export function CossPageComponent({ id, props }: { id: string; props: Record<string, Json> }) {
  const fieldId = useId();
  const label = String(props.label ?? '');
  const checked = props.initialChecked === true;
  switch (id) {
    case 'coss/switch': return <label className="sg-coss-demo-label"><Switch key={String(checked)} defaultChecked={checked} />{label}</label>;
    case 'coss/checkbox': return <label className="sg-coss-demo-label"><Checkbox key={String(checked)} defaultChecked={checked} />{label}</label>;
    case 'coss/slider': return <Slider key={String(props.initialValue)} defaultValue={Number(props.initialValue)} getAriaLabel={() => label} />;
    case 'coss/badge': return <Badge>{label}</Badge>;
    case 'coss/avatar': return <Avatar><AvatarFallback>{label}</AvatarFallback></Avatar>;
    case 'coss/separator': return <Separator />;
    case 'coss/input-group': {
      const prefix = String(props.prefix);
      const suffix = String(props.suffix);
      const value = String(props.initialValue);
      const describedBy = [prefix && `${fieldId}-prefix`, suffix && `${fieldId}-suffix`].filter(Boolean).join(' ');
      return <div className="sg-coss-demo-stack sg-coss-page-field">
        <label htmlFor={fieldId}>{label}</label>
        <InputGroup>
          {prefix && <InputGroupAddon id={`${fieldId}-prefix`}>{prefix}</InputGroupAddon>}
          <InputGroupInput key={value} id={fieldId} aria-describedby={describedBy || undefined} defaultValue={value} />
          {suffix && <InputGroupAddon id={`${fieldId}-suffix`} align="inline-end">{suffix}</InputGroupAddon>}
        </InputGroup>
      </div>;
    }
    case 'coss/textarea': {
      const value = String(props.initialValue);
      return <div className="sg-coss-demo-stack sg-coss-page-field">
        <label htmlFor={fieldId}>{label}</label>
        <Textarea key={value} id={fieldId} placeholder={String(props.placeholder)} defaultValue={value} />
      </div>;
    }
    case 'coss/progress': return <Progress className="sg-coss-page-field" value={Number(props.value)}>
      <div className="sg-coss-progress-label"><ProgressLabel>{label}</ProgressLabel><ProgressValue /></div>
      <ProgressTrack><ProgressIndicator className="motion-reduce:transition-none" /></ProgressTrack>
    </Progress>;
    case 'coss/button': return <PreviewButton props={props} />;
    case 'coss/segmented-control': return <PreviewSegments key={String(props.initialTab)} props={props} />;
    case 'coss/sheet': return <Sheet>
      <SheetTrigger render={<Button className="sg-coss-page-action" variant="outline" />}>{label}</SheetTrigger>
      <SheetPopup side={props.side === 'left' ? 'left' : 'right'} className="sg-coss-sheet sg-coss-page-sheet"
        portalProps={{ className: 'sg-coss-page-sheet-portal' }} data-preview-escape-owner=""
        closeProps={{ 'aria-label': '关闭侧栏' }}>
        <SheetHeader><SheetTitle>{String(props.title)}</SheetTitle><SheetDescription>{String(props.description)}</SheetDescription></SheetHeader>
        <SheetPanel>{String(props.body)}</SheetPanel>
      </SheetPopup>
    </Sheet>;
  }
}
