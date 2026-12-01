import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Field } from "./field";
import { Input, Select } from "./input";

describe("Field", () => {
  it("sem erro, liga a dica ao campo e não marca aria-invalid", () => {
    render(
      <Field label="Cotas" hint="Só números inteiros.">
        <Input />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Cotas" });
    expect(input).not.toHaveAttribute("aria-invalid");
    expect(input).toHaveAccessibleDescription("Só números inteiros.");
  });

  it("com erro, marca aria-invalid e descreve o campo pelo erro, fora do nome", () => {
    render(
      <Field label="Cotas" error="Use um número inteiro" hint="Só números inteiros.">
        <Input />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Cotas" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Use um número inteiro");
    expect(screen.queryByText("Só números inteiros.")).toBeNull();
  });

  it("vale também para o Select e soma o aria-describedby do próprio campo", () => {
    render(
      <>
        <p id="extra">Texto extra</p>
        <Field label="Perfil" error="Escolha o perfil">
          <Select aria-describedby="extra">
            <option>A</option>
          </Select>
        </Field>
      </>,
    );
    const select = screen.getByRole("combobox", { name: "Perfil" });
    expect(select).toHaveAttribute("aria-invalid", "true");
    expect(select).toHaveAccessibleDescription("Texto extra Escolha o perfil");
  });

  it("sem dica nem erro, o campo não tem descrição", () => {
    render(
      <Field label="Fundo">
        <Input />
      </Field>,
    );
    const input = screen.getByRole("textbox", { name: "Fundo" });
    expect(input).not.toHaveAttribute("aria-describedby");
    expect(input).not.toHaveAttribute("aria-invalid");
  });
});
