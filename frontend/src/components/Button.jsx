function Button({ variant = "primary", className = "", ...props }) {
  const classMap = {
    primary: "button-primary",
    secondary: "button-secondary",
    danger: "button-danger",
    text: "text-button",
  };

  return <button className={`${classMap[variant] || classMap.primary} ${className}`.trim()} {...props} />;
}

export default Button;
