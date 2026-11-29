import { ComponentFixture, TestBed } from '@angular/core/testing';
import { XyChartComponent } from '../charts/xy-chart/xy-chart.component';
import { XyFillComponent } from './xy-fill.component';

describe('XyFillComponent', () => {
  let component: XyFillComponent;
  let fixture: ComponentFixture<XyFillComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [XyFillComponent],
      providers: [XyChartComponent],
    }).compileComponents();
  });

  beforeEach(() => {
    fixture = TestBed.createComponent(XyFillComponent);
    component = fixture.componentInstance;
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
