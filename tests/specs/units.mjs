/* tests/specs/units.mjs — unit conversion.
 * Expected values are the exact definitional conversions (the international
 * inch is exactly 2.54 cm, the mile exactly 1.609344 km, the avoirdupois
 * pound exactly 0.45359237 kg, the US gallon exactly 3.785411784 L) printed to
 * the ten significant digits the tool shows. */
import assert from 'node:assert/strict';

export const specs = [
  { id: 'length-convert', async run(t) {
    await t.setValue('[data-input]', '1');
    await t.setOpt('from', 'km');
    await t.setOpt('to', 'mi');
    await t.run();
    assert.equal(await t.text(), '1 km = 0.6213711922 mi');
    const kv = await t.kv();
    assert.equal(kv.m, '1000');
    assert.equal(kv.ft, '3280.839895');
    assert.equal(kv.in, '39370.07874');
  } },
  { id: 'mass-convert', async run(t) {
    await t.setValue('[data-input]', '1');
    await t.setOpt('from', 'kg');
    await t.setOpt('to', 'lb');
    await t.run();
    assert.equal(await t.text(), '1 kg = 2.204622622 lb');
    assert.equal((await t.kv()).g, '1000');
  } },
  { id: 'volume-convert', async run(t) {
    await t.setValue('[data-input]', '1');
    await t.setOpt('from', 'l');
    await t.setOpt('to', 'gal');
    await t.run();
    assert.equal(await t.text(), '1 l = 0.2641720524 gal');
    const kv = await t.kv();
    assert.equal(kv.ml, '1000');
    assert.equal(kv['gal uk'], '0.2199692483');
  } },
  { id: 'area-convert', async run(t) {
    await t.setValue('[data-input]', '1');
    await t.setOpt('from', 'acres');
    await t.setOpt('to', 'm²');
    await t.run();
    assert.equal(await t.text(), '1 acres = 4046.856422 m²');
    assert.equal((await t.kv()).ha, '0.4046856422');
  } },
  { id: 'speed-convert', async run(t) {
    await t.setValue('[data-input]', '1');
    await t.setOpt('from', 'm/s');
    await t.setOpt('to', 'km/h');
    await t.run();
    assert.equal(await t.text(), '1 m/s = 3.6 km/h');
    assert.equal((await t.kv()).mph, '2.236936292');
  } },
  { id: 'data-size-convert', async run(t) {
    await t.setValue('[data-input]', '1');
    await t.setOpt('from', 'GiB');
    await t.setOpt('to', 'GB');
    await t.run();
    assert.equal(await t.text(), '1 GiB = 1.073741824 GB');
    const kv = await t.kv();
    assert.equal(kv.MiB, '1024');
    assert.equal(kv.bit, '8589934592');
  } },
  { id: 'time-convert', async run(t) {
    await t.setValue('[data-input]', '1');
    await t.setOpt('from', 'day');
    await t.setOpt('to', 'h');
    await t.run();
    assert.equal(await t.text(), '1 day = 24 h');
    assert.equal((await t.kv()).min, '1440');
  } },
  { id: 'temperature-convert', async run(t) {
    await t.setValue('[data-input]', '100');
    await t.run();
    assert.equal(await t.text(), '100 °C = 212 °F');
    assert.equal((await t.kv()).K, '373.15');
    await t.setValue('[data-input]', '-40');
    await t.run();
    assert.equal(await t.text(), '-40 °C = -40 °F');
    await t.setOpt('from', 'K');
    await t.setOpt('to', '°R');
    await t.setValue('[data-input]', '0');
    await t.run();
    assert.equal(await t.text(), '0 K = 0 °R');
  } },

  { id: 'inches-to-cm', async run(t) {
    await t.setValue('[data-input]', '12');
    await t.run();
    assert.equal(await t.text(), '12 in = 30.48 cm');
    assert.equal((await t.kv())['One step of the scale'], '1 in = 2.54 cm');
  } },
  { id: 'cm-to-inches', async run(t) {
    await t.setValue('[data-input]', '30.48');
    await t.run();
    assert.equal(await t.text(), '30.48 cm = 12 in');
  } },
  { id: 'feet-to-meters', async run(t) {
    await t.setValue('[data-input]', '6');
    await t.run();
    assert.equal(await t.text(), '6 ft = 1.8288 m');
  } },
  { id: 'meters-to-feet', async run(t) {
    await t.setValue('[data-input]', '1.8288');
    await t.run();
    assert.equal(await t.text(), '1.8288 m = 6 ft');
    assert.equal((await t.kv())['One step of the scale'], '1 m = 3.280839895 ft');
  } },
  { id: 'miles-to-km', async run(t) {
    await t.setValue('[data-input]', '5');
    await t.run();
    assert.equal(await t.text(), '5 mi = 8.04672 km');
    assert.equal((await t.kv())['One step of the scale'], '1 mi = 1.609344 km');
  } },
  { id: 'km-to-miles', async run(t) {
    await t.setValue('[data-input]', '8.04672');
    await t.run();
    assert.equal(await t.text(), '8.04672 km = 5 mi');
  } },
  { id: 'yards-to-meters', async run(t) {
    await t.setValue('[data-input]', '100');
    await t.run();
    assert.equal(await t.text(), '100 yd = 91.44 m');
  } },
  { id: 'kg-to-lbs', async run(t) {
    await t.setValue('[data-input]', '70');
    await t.run();
    assert.equal(await t.text(), '70 kg = 154.3235835 lb');
  } },
  { id: 'lbs-to-kg', async run(t) {
    await t.setValue('[data-input]', '10');
    await t.run();
    assert.equal(await t.text(), '10 lb = 4.5359237 kg');
  } },
  { id: 'grams-to-ounces', async run(t) {
    await t.setValue('[data-input]', '100');
    await t.run();
    assert.equal(await t.text(), '100 g = 3.527396195 oz');
  } },
  { id: 'ounces-to-grams', async run(t) {
    await t.setValue('[data-input]', '4');
    await t.run();
    assert.equal(await t.text(), '4 oz = 113.3980925 g');
  } },
  { id: 'liters-to-gallons', async run(t) {
    await t.setValue('[data-input]', '10');
    await t.run();
    assert.equal(await t.text(), '10 l = 2.641720524 gal');
  } },
  { id: 'gallons-to-liters', async run(t) {
    await t.setValue('[data-input]', '5');
    await t.run();
    assert.equal(await t.text(), '5 gal = 18.92705892 l');
    assert.equal((await t.kv())['One step of the scale'], '1 gal = 3.785411784 l');
  } },
  { id: 'ml-to-cups', async run(t) {
    await t.setValue('[data-input]', '500');
    await t.run();
    assert.equal(await t.text(), '500 ml = 2.113376419 cups');
  } },
  { id: 'sqft-to-sqm', async run(t) {
    await t.setValue('[data-input]', '1000');
    await t.run();
    assert.equal(await t.text(), '1000 ft² = 92.90304 m²');
  } },
  { id: 'sqm-to-sqft', async run(t) {
    await t.setValue('[data-input]', '100');
    await t.run();
    assert.equal(await t.text(), '100 m² = 1076.391042 ft²');
  } },
  { id: 'acres-to-hectares', async run(t) {
    await t.setValue('[data-input]', '10');
    await t.run();
    assert.equal(await t.text(), '10 acres = 4.046856422 ha');
  } },
  { id: 'hectares-to-acres', async run(t) {
    await t.setValue('[data-input]', '5');
    await t.run();
    assert.equal(await t.text(), '5 ha = 12.35526907 acres');
  } },
  { id: 'mph-to-kmh', async run(t) {
    await t.setValue('[data-input]', '60');
    await t.run();
    assert.equal(await t.text(), '60 mph = 96.56064 km/h');
  } },
  { id: 'kmh-to-mph', async run(t) {
    await t.setValue('[data-input]', '100');
    await t.run();
    assert.equal(await t.text(), '100 km/h = 62.13711922 mph');
  } },
  { id: 'knots-to-mph', async run(t) {
    await t.setValue('[data-input]', '20');
    await t.run();
    assert.equal(await t.text(), '20 kn = 23.01558896 mph');
  } },
  { id: 'mb-to-gb', async run(t) {
    await t.setValue('[data-input]', '2048');
    await t.run();
    assert.equal(await t.text(), '2048 MB = 2.048 GB');
    assert.equal((await t.kv())['One step of the scale'], '1 MB = 0.001 GB');
  } },
  { id: 'gb-to-mb', async run(t) {
    await t.setValue('[data-input]', '1.5');
    await t.run();
    assert.equal(await t.text(), '1.5 GB = 1500 MB');
  } },
  { id: 'bytes-to-mb', async run(t) {
    await t.setValue('[data-input]', '1500000');
    await t.run();
    assert.equal(await t.text(), '1500000 B = 1.5 MB');
  } },
  { id: 'celsius-to-fahrenheit', async run(t) {
    await t.setValue('[data-input]', '100');
    await t.run();
    assert.equal(await t.text(), '100 °C = 212 °F');
    assert.equal((await t.kv())['One step of the scale'], '°F = °C × 9/5 + 32');
  } },
  { id: 'fahrenheit-to-celsius', async run(t) {
    await t.setValue('[data-input]', '212');
    await t.run();
    assert.equal(await t.text(), '212 °F = 100 °C');
  } },
];
