import { ChangeDetectionStrategy, Component, ElementRef, Renderer2, effect, inject, input } from '@angular/core';
import {
  Activity, Ambulance, ArrowLeft, ArrowRight, BedDouble, Bell, Bone, BookOpen, Bot, Brain, BrainCircuit,
  Building2, Calendar, CalendarDays, CalendarPlus, Car, Check, CheckCircle2, ChevronDown, ChevronLeft,
  ChevronRight, ChevronUp, CircleAlert, Clock, CloudUpload, Droplet, ExternalLink, Eye, EyeOff, FileHeart,
  FlaskConical, Flower2, GraduationCap, Globe, HeartPulse, Hospital, Info, Languages, Loader, LocateFixed,
  Lock, LogOut, Mail, MapPin, Menu, MessageSquareText, Minus, Navigation, Paperclip, Phone, Plus, Radio,
  ScanFace, ScanLine, Search, Send, ShieldCheck, Siren, Smile, Sparkles, Star, Stethoscope, Trash2, User,
  UserRound, Users, Wind, X, Zap, Baby, BadgeCheck, Heart, Map as MapIcon, type IconNode,
} from 'lucide';

/** Outline icons from Lucide (ISC). Only the icons listed here are bundled. */
const ICONS: Record<string, IconNode> = {
  activity: Activity, ambulance: Ambulance, 'arrow-left': ArrowLeft, 'arrow-right': ArrowRight,
  bed: BedDouble, bell: Bell, bone: Bone, 'book-open': BookOpen, bot: Bot, brain: Brain,
  'brain-circuit': BrainCircuit, building: Building2, calendar: Calendar, 'calendar-days': CalendarDays,
  'calendar-plus': CalendarPlus, car: Car, check: Check, 'check-circle': CheckCircle2, 'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft, 'chevron-right': ChevronRight, 'chevron-up': ChevronUp, alert: CircleAlert,
  clock: Clock, upload: CloudUpload, droplet: Droplet, 'external-link': ExternalLink, eye: Eye, 'eye-off': EyeOff,
  'file-heart': FileHeart, flask: FlaskConical, flower: Flower2, graduation: GraduationCap, globe: Globe,
  'heart-pulse': HeartPulse, heart: Heart, hospital: Hospital, info: Info, languages: Languages, loader: Loader,
  locate: LocateFixed, lock: Lock, 'log-out': LogOut, mail: Mail, 'map-pin': MapPin, map: MapIcon, menu: Menu,
  message: MessageSquareText, minus: Minus, navigation: Navigation, paperclip: Paperclip, phone: Phone,
  plus: Plus, radio: Radio, 'scan-face': ScanFace, scanner: ScanLine, search: Search, send: Send,
  'shield-check': ShieldCheck, siren: Siren, smile: Smile, sparkles: Sparkles, star: Star,
  stethoscope: Stethoscope, trash: Trash2, user: User, 'user-round': UserRound, users: Users, wind: Wind, x: X,
  zap: Zap, baby: Baby, 'badge-check': BadgeCheck,
};

export type IconName = keyof typeof ICONS;

/**
 * <mn-icon name="heart-pulse" [size]="20" />
 * Decorative by default (aria-hidden). Pass `label` when the icon is the only content.
 */
@Component({
  selector: 'mn-icon',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0 items-center justify-center', '[attr.aria-hidden]': 'label() ? null : "true"', '[attr.role]': 'label() ? "img" : null', '[attr.aria-label]': 'label() || null' },
})
export class IconComponent {
  readonly name = input.required<string>();
  readonly size = input(20);
  readonly strokeWidth = input(1.75);
  readonly label = input<string>('');

  private el = inject(ElementRef<HTMLElement>);
  private r = inject(Renderer2);

  constructor() {
    effect(() => {
      const host = this.el.nativeElement as HTMLElement;
      host.replaceChildren();
      const node = ICONS[this.name()] ?? ICONS['info'];
      const svg = this.r.createElement('svg', 'svg') as SVGElement;
      const attrs: Record<string, string> = {
        xmlns: 'http://www.w3.org/2000/svg', width: String(this.size()), height: String(this.size()),
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': String(this.strokeWidth()),
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', focusable: 'false',
      };
      for (const [k, v] of Object.entries(attrs)) this.r.setAttribute(svg, k, v);
      for (const [tag, a] of node) {
        const child = this.r.createElement(tag, 'svg');
        for (const [k, v] of Object.entries(a)) if (v !== undefined) this.r.setAttribute(child, k, String(v));
        this.r.appendChild(svg, child);
      }
      this.r.appendChild(host, svg);
    });
  }
}
