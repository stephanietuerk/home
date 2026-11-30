/* eslint-disable  @typescript-eslint/no-explicit-any */
import { Renderer2 } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HoverMoveDirectiveStub } from '../testing/stubs/hover-move.directive.stub';

describe('HoverMoveDirective', () => {
  let directive: HoverMoveDirectiveStub;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [HoverMoveDirectiveStub, Renderer2],
    });
    directive = TestBed.inject(HoverMoveDirectiveStub);
    directive.unlistenTouchStart = [
      () => {
        return;
      },
    ];
    directive.unlistenPointerEnter = [
      () => {
        return;
      },
    ];
  });

  describe('onPointerEnter()', () => {
    let event: any;
    let element: any;
    beforeEach(() => {
      event = 'event';
      element = 'element';
      spyOn(directive, 'onElementPointerEnter');
      spyOn(directive, 'setPointerMoveListener');
      spyOn(directive, 'setPointerLeaveListener');
    });
    it('calls elementPointerEnter()', () => {
      directive.onPointerEnter(event as any, element as any);
      expect(directive.onElementPointerEnter).toHaveBeenCalledOnceWith(
        event as any
      );
    });
    it('calls setPointerMoveListener()', () => {
      directive.onPointerEnter(event as any, element as any);
      expect(directive.setPointerMoveListener).toHaveBeenCalledOnceWith(
        element as any
      );
    });
    it('calls setPointerLeaveListener()', () => {
      directive.onPointerEnter(event as any, element as any);
      expect(directive.setPointerLeaveListener).toHaveBeenCalledOnceWith(
        element as any
      );
    });
  });

  describe('holdOnTap', () => {
    let element: HTMLElement;
    const send = (target: EventTarget, type: string, pointerType: string) =>
      target.dispatchEvent(
        new PointerEvent(type, { pointerType, bubbles: true })
      );
    const tap = () => {
      directive.onPointerEnter(
        new PointerEvent('pointerenter', { pointerType: 'touch' }),
        element
      );
      send(element, 'pointerup', 'touch');
      send(element, 'pointerleave', 'touch');
    };
    beforeEach(() => {
      element = document.createElement('div');
      document.body.appendChild(element);
      (directive as any).renderer = {
        listen: (target: any, type: string, callback: any) => {
          const el =
            target === 'document'
              ? document
              : target === 'window'
                ? window
                : target;
          el.addEventListener(type, callback);
          return () => el.removeEventListener(type, callback);
        },
      };
      spyOn(directive, 'onElementPointerEnter');
      spyOn(directive, 'onElementPointerMove');
      spyOn(directive, 'onElementPointerLeave');
      directive.holdOnTap = true;
    });
    afterEach(() => {
      send(document.body, 'pointerdown', 'touch');
      element.remove();
    });
    it('starts the hover on a tap and holds it', () => {
      tap();
      expect(directive.onElementPointerMove).toHaveBeenCalledTimes(1);
      expect(directive.onElementPointerLeave).not.toHaveBeenCalled();
    });
    it('ends the hover on a tap elsewhere', () => {
      tap();
      send(document.body, 'pointerdown', 'touch');
      expect(directive.onElementPointerLeave).toHaveBeenCalledTimes(1);
    });
    it('ends the hover on scroll', () => {
      tap();
      window.dispatchEvent(new Event('scroll'));
      expect(directive.onElementPointerLeave).toHaveBeenCalledTimes(1);
    });
    it('keeps the hover on a second tap on the element', () => {
      tap();
      send(element, 'pointerdown', 'touch');
      tap();
      expect(directive.onElementPointerLeave).not.toHaveBeenCalled();
      expect(directive.onElementPointerMove).toHaveBeenCalledTimes(2);
    });
    it('does not hold a touch that became a scroll', () => {
      directive.onPointerEnter(
        new PointerEvent('pointerenter', { pointerType: 'touch' }),
        element
      );
      send(element, 'pointercancel', 'touch');
      send(element, 'pointerleave', 'touch');
      expect(directive.onElementPointerLeave).toHaveBeenCalledTimes(1);
    });
    it('lets a touch scroll the page', () => {
      const event = new Event('touchstart', { cancelable: true });
      directive.onTouchStart(event as any);
      expect(event.defaultPrevented).toBeFalse();
    });
    it('cancels touchstart when false', () => {
      directive.holdOnTap = false;
      const event = new Event('touchstart', { cancelable: true });
      directive.onTouchStart(event as any);
      expect(event.defaultPrevented).toBeTrue();
    });
    it('does not hold a mouse hover', () => {
      directive.onPointerEnter(
        new PointerEvent('pointerenter', { pointerType: 'mouse' }),
        element
      );
      send(element, 'pointerup', 'mouse');
      send(element, 'pointerleave', 'mouse');
      expect(directive.onElementPointerLeave).toHaveBeenCalledTimes(1);
    });
    it('does not hold a tap when false', () => {
      directive.holdOnTap = false;
      tap();
      expect(directive.onElementPointerMove).not.toHaveBeenCalled();
      expect(directive.onElementPointerLeave).toHaveBeenCalledTimes(1);
    });
  });
});
