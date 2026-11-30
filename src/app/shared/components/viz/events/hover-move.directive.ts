import { Directive, Input } from '@angular/core';
import { pointer } from 'd3';
import { UnlistenFunction } from './event.directive';
import { HoverDirective } from './hover.directive';

@Directive()
export abstract class HoverMoveDirective extends HoverDirective {
  /**
   * If true, a tap on a touch screen starts the hover and holds it until the
   * user taps elsewhere or scrolls. If false, touch hovers last only as long as
   * the touch does.
   */
  @Input() holdOnTap = false;
  unlistenPointerMove: UnlistenFunction;
  private unlistenPointerUp: UnlistenFunction;
  private unlistenHold: UnlistenFunction;
  private tapped = false;

  abstract onElementPointerMove(event: PointerEvent): void;

  // Canceling touchstart would keep swipes that begin on the chart from
  // scrolling the page
  override onTouchStart(event: TouchEvent): void {
    if (!this.holdOnTap) {
      super.onTouchStart(event);
    }
  }

  override onPointerEnter(event: PointerEvent, el: Element): void {
    this.releaseHold();
    this.onElementPointerEnter(event);
    this.setPointerMoveListener(el);
    if (this.holdOnTap) {
      this.setPointerUpListener(el);
    }
    this.setPointerLeaveListener(el);
  }

  setPointerMoveListener(el) {
    this.unlistenPointerMove = this.renderer.listen(
      el,
      'pointermove',
      (event) => {
        this.onElementPointerMove(event);
      }
    );
  }

  // A tap sends no pointermove. A touch that turns into a scroll sends
  // pointercancel instead of pointerup, so it isn't taken for a tap.
  private setPointerUpListener(el: Element): void {
    this.tapped = false;
    this.unlistenPointerUp = this.renderer.listen(el, 'pointerup', (event) => {
      if (event.pointerType === 'touch') {
        this.tapped = true;
        this.onElementPointerMove(event);
      }
    });
  }

  override setPointerLeaveListener(el: Element) {
    this.unlistenPointerLeave = this.renderer.listen(
      el,
      'pointerleave',
      (event) => {
        this.unlistenPointerMove();
        this.unlistenPointerLeave();
        this.unlistenPointerUp?.();
        if (this.holdOnTap && this.tapped) {
          this.hold(el, event);
        } else {
          this.onElementPointerLeave(event);
        }
      }
    );
  }

  private hold(el: Element, leaveEvent: PointerEvent): void {
    const end = () => {
      this.releaseHold();
      this.onElementPointerLeave(leaveEvent);
    };
    const unlisteners = [
      this.renderer.listen('document', 'pointerdown', (event) => {
        // A tap on the element itself starts a new hover
        if (!el.contains(event.target)) {
          end();
        }
      }),
      this.renderer.listen('window', 'scroll', end),
    ];
    this.unlistenHold = () => unlisteners.forEach((unlisten) => unlisten());
    this.destroyRef.onDestroy(() => this.releaseHold());
  }

  private releaseHold(): void {
    this.unlistenHold?.();
    this.unlistenHold = null;
    this.tapped = false;
  }

  getPointerValuesArray(event: PointerEvent): [number, number] {
    return pointer(event);
  }
}
