import {
  Button,
  Checkbox,
  CurrencyInput,
  DateInput,
  EmailInput,
  InputBuilder,
  NumberInput,
  Page,
  PasswordInput,
  PhoneInput,
  Radio,
  RangeInput,
  Section,
  Select,
  TextArea,
  TextInput
} from '#src';

function noop() {
  return () => {
    console.log('noop');
  };
}

<template>
  <style scoped>
    .select {
      display: flex;
      flex-direction: column;
      gap: var(--spacing-container-2);
    }
  </style>

  <Page @title="Inputs">
    <Section @title="Text">
      <p>
        <TextInput />
        <TextInput @value="text" />
        <TextInput disabled />
      </p>
    </Section>

    <Section @title="Number">
      <p>
        <NumberInput />
        <NumberInput @value={{1234}} />
        <NumberInput disabled />
      </p>
    </Section>

    <Section @title="CurrencyInput">
      <p>
        <CurrencyInput />
        <CurrencyInput @value={{1234}} />
        <CurrencyInput @disabled={{true}} />
      </p>
    </Section>

    <Section @title="Phone">
      <p>
        <PhoneInput />
        <PhoneInput @value="+49160412341234" />
        <PhoneInput disabled />
      </p>
    </Section>

    <Section @title="Email">
      <p>
        <EmailInput />
        <EmailInput @value="admin@example.com" />
        <EmailInput disabled />
      </p>
    </Section>

    <Section @title="Date">
      <p>
        <DateInput />
        <DateInput @value="1970-01-01" />
        <DateInput disabled />
      </p>
    </Section>

    <Section @title="Password">
      <p>
        <PasswordInput />
        <PasswordInput @value="secret" />
        <PasswordInput disabled />
      </p>
    </Section>

    <Section @title="Select">
      <p>
        <Select as |s|>
          <s.Option @value="Banana" />
          <s.Option @value="Apple" />
          <s.Option @value="Pear" />
        </Select>

        <Select @multiple={{true}} as |s|>
          <s.Option @value="Banana" />
          <s.Option @value="Apple" />
          <s.Option @value="Pear" />
        </Select>
      </p>

      <div class="select">
        <Select as |s|>
          <s.Option @value="Banana" />
          <s.Option @value="Apple" />
          <s.Option @value="Pear" />
        </Select>

        <Select @multiple={{true}} as |s|>
          <s.Option @value="Banana" />
          <s.Option @value="Apple" />
          <s.Option @value="Pear" />
        </Select>
      </div>
    </Section>

    <Section @title="Radio">
      <p>
        <Radio />
        <Radio checked />
        <Radio disabled />
      </p>
    </Section>

    <Section @title="Checkbox">
      <p>
        <Checkbox />
        <Checkbox checked />
        <Checkbox disabled />
      </p>
    </Section>

    <Section @title="Range">
      <p>
        <RangeInput />
        <RangeInput @value={{10}} />
        <RangeInput disabled />
        some text
        <RangeInput />
      </p>
      <p>
        <RangeInput @orientation="vertical" />
        some text
      </p>
    </Section>

    <Section @title="Textarea">
      <TextArea />
    </Section>

    <Section @title="Input + Button">
      <p>
        <TextInput />
        <DateInput @value="1970-01-01" />
        <Select as |s|>
          <s.Option @value="Banana" />
          <s.Option @value="Apple" />
          <s.Option @value="Pear" />
        </Select>
        <Select @multiple={{true}} as |s|>
          <s.Option @value="Banana" />
          <s.Option @value="Apple" />
          <s.Option @value="Pear" />
        </Select>
        <Button @push={{(noop)}}>Start</Button>
      </p>
    </Section>

    <Section @title="Builder">
      <p>
        <InputBuilder as |b|>
          <b.Prefix>Pre</b.Prefix>
          <b.Affix>Aff</b.Affix>
          <TextInput />
          <b.Affix>Aff</b.Affix>
          <b.Suffix>Post</b.Suffix>
        </InputBuilder>

        <Button @push={{(noop)}}>Start</Button>
      </p>
    </Section>

    <Section @title="Extended Builder">
      <p>
        <InputBuilder as |b|>
          <b.Prefix>Pre</b.Prefix>
          <b.Prefix>Pre</b.Prefix>
          <b.Affix>Aff</b.Affix>
          <b.Affix>Aff</b.Affix>
          <TextInput />
          <b.Affix>[Icon of sth]</b.Affix>
          <b.Affix>Aff</b.Affix>
          <b.Suffix>Post</b.Suffix>
          <b.Suffix>Post</b.Suffix>
        </InputBuilder>
      </p>
    </Section>

  </Page>
</template>
