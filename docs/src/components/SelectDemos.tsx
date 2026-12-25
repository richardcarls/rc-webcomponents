import type * as React from 'react';
import { useEffect, useRef, useState } from 'react';

import type { RCSelect, RCSelectChangeEvent } from '@rcarls/rc-webcomponents/rc-select';
import { DemoFrame } from './DemoFrame';

export function SingleSelectDemo() {
  const [selectEl, setSelectEl] = useState<HTMLElement | null>(null);
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    if (!selectEl) {
      return;
    }

    const handleChange = (event: Event) => {
      const { value } = (event as CustomEvent<RCSelectChangeEvent>).detail;

      setLog((current) => [`rc-select-change -> value: "${value}"`, ...current].slice(0, 20));
    };

    selectEl.addEventListener('rc-select-change', handleChange);

    return () => selectEl.removeEventListener('rc-select-change', handleChange);
  }, [selectEl]);

  return (
    <DemoFrame>
      <div className="demo-row">
        <div className="demo-col">
          <label>Country</label>
          <rc-select
            ref={(el) => setSelectEl(el as HTMLElement | null)}
            placeholder="Choose a country..."
          >
            <select name="country">
              <option value="">Choose a country...</option>
              <option value="us">United States</option>
              <option value="ca">Canada</option>
              <option value="mx">Mexico</option>
              <option value="gb">United Kingdom</option>
              <option value="fr">France</option>
              <option value="de">Germany</option>
              <option value="jp">Japan</option>
              <option value="au">Australia</option>
              <option value="br">Brazil</option>
              <option value="in">India</option>
            </select>
          </rc-select>
        </div>
        <div className="demo-col">
          <label>Priority</label>
          <rc-select placeholder="Select priority...">
            <select name="priority">
              <option value="">Select priority...</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
              <option value="critical" disabled>
                Critical (unavailable)
              </option>
            </select>
          </rc-select>
        </div>
      </div>
      <div className="demo-event-log">
        {log.length ? (
          log.map((message) => <p key={message}>{message}</p>)
        ) : (
          <p className="demo-placeholder">Events will appear here...</p>
        )}
      </div>
    </DemoFrame>
  );
}

export function MultiSelectDemo() {
  const [selectEl, setSelectEl] = useState<HTMLElement | null>(null);
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    if (!selectEl) {
      return;
    }

    const handleChange = (event: Event) => {
      const { value } = (event as CustomEvent<RCSelectChangeEvent>).detail;
      const values = Array.isArray(value) ? value.join(', ') : value;

      setLog((current) => [`rc-select-change -> value: [${values}]`, ...current].slice(0, 20));
    };

    selectEl.addEventListener('rc-select-change', handleChange);

    return () => selectEl.removeEventListener('rc-select-change', handleChange);
  }, [selectEl]);

  return (
    <DemoFrame>
      <div className="demo-row">
        <div className="demo-col">
          <label>Tags</label>
          <rc-select ref={(el) => setSelectEl(el as HTMLElement | null)} placeholder="Add tags...">
            <select name="tags" multiple>
              <option value="bug">Bug</option>
              <option value="feature">Feature</option>
              <option value="docs">Documentation</option>
              <option value="design">Design</option>
              <option value="performance">Performance</option>
              <option value="security">Security</option>
              <option value="accessibility">Accessibility</option>
              <option value="testing">Testing</option>
            </select>
          </rc-select>
        </div>
      </div>
      <div className="demo-event-log">
        {log.length ? (
          log.map((message) => <p key={message}>{message}</p>)
        ) : (
          <p className="demo-placeholder">Events will appear here...</p>
        )}
      </div>
    </DemoFrame>
  );
}

export function SelectFormDemo() {
  const [output, setOutput] = useState('Submit or reset to compare selection with form data.');
  const selectRef = useRef<RCSelect>(null);

  const report = ($form: HTMLFormElement) => {
    const data = new FormData($form);
    const selection = selectRef.current?.selectedValues.join(', ') || '(none)';

    setOutput(`Selection: ${selection}\nFormData: ${JSON.stringify(Array.from(data.entries()))}`);
  };

  return (
    <DemoFrame>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          report(event.currentTarget);
        }}
        onReset={(event) => {
          const $form = event.currentTarget;

          setTimeout(() => report($form), 0);
        }}
      >
        <label htmlFor="demo-form-roles">Roles</label>
        <rc-select ref={selectRef} placeholder="Select roles">
          <select id="demo-form-roles" name="roles" multiple defaultValue={['editor']}>
            <option value="admin">Administrator</option>
            <option value="editor">Editor</option>
            <option value="viewer">Viewer</option>
          </select>
        </rc-select>
        <button type="submit">Show form data</button>
        <button type="reset">Reset</button>
      </form>
      <pre className="demo-form-output" role="status">
        {output}
      </pre>
    </DemoFrame>
  );
}

export function DynamicOptionsDemo() {
  const selectRef = useRef<RCSelect>(null);
  const countRef = useRef(2);

  const addDynamicOption = () => {
    const nativeSelect = selectRef.current?.querySelector('select');

    if (!nativeSelect) {
      return;
    }

    countRef.current += 1;

    const option = document.createElement('option');

    option.value = `item${countRef.current}`;
    option.text = `Item ${countRef.current}`;
    nativeSelect.add(option);
  };

  return (
    <DemoFrame>
      <div className="demo-row">
        <rc-select ref={selectRef} placeholder="Choose an item...">
          <select name="dynamic">
            <option value="">Choose an item...</option>
            <option value="item1">Item 1</option>
            <option value="item2">Item 2</option>
          </select>
        </rc-select>
        <button type="button" onClick={addDynamicOption}>
          Add option
        </button>
      </div>
    </DemoFrame>
  );
}
